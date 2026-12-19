use std::sync::MutexGuard;
use std::time::{Duration, Instant};

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use sha2::{Digest, Sha256};

use super::*;
use crate::{random_bytes, random_hex};

const DEVICE_GRANT: &str = "urn:ietf:params:oauth:grant-type:device_code";
const FORM: &str = "application/x-www-form-urlencoded";
const MAX_DEVICE_TIME: u64 = 900;

enum Ticket {
    Pkce(String),
    Device { client: String, code: String, interval: u64, next: Instant },
}

pub(crate) struct Pending {
    flow: String,
    snapshot: Snapshot,
    provider: Provider,
    expires: Instant,
    // android's monotonic clock pauses during deep sleep.
    expires_ms: i64,
    // while posting, leave only the reservation so cancel and replacement still win.
    ticket: Option<Ticket>,
}

impl Pending {
    fn expired(&self) -> bool {
        Instant::now() >= self.expires || now_ms() >= self.expires_ms
    }

    fn take(core: &Core, acc: &Accounts, pid: &str, flow: &str, in_flight: bool) -> Result<Self, &'static str> {
        let current = active(core, acc, pid);
        let held = lock(&core.writer_oauth).take_if(|p| p.flow == flow && p.ticket.is_none() == in_flight);
        let profile = current?;
        let pending = held.ok_or("expired")?;
        pending.snapshot.check(acc, profile)?;
        if pending.expired() { return Err("expired"); }
        Ok(pending)
    }

    fn reserve(self, core: &Core) {
        *lock(&core.writer_oauth) = Some(self);
    }

    fn wait(mut self, core: &Core, ticket: Ticket, interval: u64) -> Value {
        self.ticket = Some(ticket);
        self.reserve(core);
        json!({"ok":false, "error":"pending", "interval":interval})
    }
}

fn response(resp: Response, hf: bool) -> Result<Value, &'static str> {
    if resp.body.len() as u64 > http::PRIVATE_LIMIT { return Err("provider"); }
    if resp.status == 200 {
        let body: Value = serde_json::from_slice(&resp.body).map_err(|_| "provider")?;
        return if body.is_object() && body["error"].is_null() { Ok(body) } else { Err("provider") };
    }
    if hf && (400..500).contains(&resp.status) {
        let body = serde_json::from_slice::<Value>(&resp.body).unwrap_or_default();
        return Err(match body["error"].as_str() {
            Some("authorization_pending") => "pending",
            Some("slow_down") => "slow_down",
            Some("access_denied") => "denied",
            Some("expired_token") => "expired",
            Some("invalid_client" | "unauthorized_client" | "invalid_scope") => "invalid_client",
            Some("invalid_grant") => "invalid_code",
            _ if resp.status == 401 => "invalid_client",
            _ if resp.status == 403 => "denied",
            _ if resp.status == 429 => "limit",
            _ => "provider",
        });
    }
    Err(match resp.status {
        400 | 403 => "invalid_code",
        401 => "auth",
        429 => "limit",
        _ => "provider",
    })
}

pub(super) fn start(core: &Core, pid: &str, data: &Value, acc: MutexGuard<'_, Accounts>) -> Result<Value, &'static str> {
    let (base, model) = target(data)?;
    let client = data["clientId"].as_str().ok_or("invalid_client")?.trim();
    if data.as_object().map(|m| m.len()) != Some(3) { return Err("invalid_input"); }
    let auth = match base {
        OPENROUTER if client.is_empty() => Auth::OpenRouter,
        HUGGING_FACE if !client.is_empty() && client.len() <= 256
            && client.bytes().all(|b| b.is_ascii_alphanumeric() || b"-._~".contains(&b)) => Auth::HuggingFace,
        OPENROUTER | HUGGING_FACE => return Err("invalid_client"),
        _ => return Err("invalid_url"),
    };
    let snapshot = Snapshot::new(&acc, acc.active_profile().ok_or("profile_changed")?)?;
    let flow = random_hex(16);
    let started = Instant::now();
    let started_ms = now_ms();
    let lifetime = if base == OPENROUTER { 600 } else { MAX_DEVICE_TIME };
    let mut pending = Pending {
        flow: flow.clone(), snapshot,
        provider: Provider { base_url: base.into(), model: model.into(), auth, ..Provider::default() },
        expires: started + Duration::from_secs(lifetime),
        expires_ms: started_ms + lifetime as i64 * 1000, ticket: None,
    };
    if base == OPENROUTER {
        let verifier = URL_SAFE_NO_PAD.encode(random_bytes::<32>());
        let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
        let url = format!("https://openrouter.ai/auth?code_challenge={challenge}&code_challenge_method=S256&key_label=Baka&limit=5&expiration=30-days");
        pending.ticket = Some(Ticket::Pkce(verifier));
        pending.reserve(core);
        return Ok(json!({"ok":true, "flow":flow, "url":url, "userCode":"", "interval":0}));
    }
    let req = post(http::HF_DEVICE, FORM, http::form_body(&[("client_id", client), ("scope", "inference-api")]));
    pending.reserve(core);
    drop(acc);
    let result = send(core, &req).and_then(|r| response(r, true));
    let acc = core.accounts();
    let mut pending = Pending::take(core, &acc, pid, &flow, true)?;
    let body = match result {
        Err("pending" | "slow_down") => return Err("provider"),
        other => other?,
    };
    let url = body["verification_uri"].as_str().ok_or("provider")?;
    let user = body["user_code"].as_str().ok_or("provider")?;
    let device = body["device_code"].as_str().ok_or("provider")?;
    let seconds = body["expires_in"].as_u64().ok_or("provider")?.min(MAX_DEVICE_TIME);
    let interval = match body.get("interval") {
        None => 5,
        Some(v) => v.as_u64().filter(|n| (1..=MAX_DEVICE_TIME).contains(n)).ok_or("provider")?,
    };
    if !valid_secret(device) || !url.starts_with("https://huggingface.co/") || !valid_base(url)
        || user.is_empty() || user.len() > 32 || !user.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
        || user.contains(device) || url.contains(device)
    {
        return Err("provider");
    }
    pending.expires = started + Duration::from_secs(seconds);
    pending.expires_ms = started_ms + seconds as i64 * 1000;
    if pending.expired() { return Err("expired"); }
    pending.ticket = Some(Ticket::Device {
        client: client.into(), code: device.into(), interval, next: Instant::now() + Duration::from_secs(interval),
    });
    pending.reserve(core);
    Ok(json!({"ok":true, "flow":flow, "url":url, "userCode":user, "interval":interval}))
}

pub(super) fn finish(core: &Core, pid: &str, data: &Value, acc: MutexGuard<'_, Accounts>) -> Result<Value, &'static str> {
    let flow = data["flow"].as_str().ok_or("expired")?;
    let mut pending = Pending::take(core, &acc, pid, flow, false)?;
    let input = data["code"].as_str().ok_or("invalid_code")?.trim();
    if data.as_object().map(|m| m.len()) != Some(2) { return Err("invalid_input"); }
    let mut ticket = pending.ticket.take().ok_or("expired")?;
    let req = match &ticket {
        Ticket::Pkce(verifier) => {
            if !valid_secret(input) || input.contains("://") { return Err("invalid_code"); }
            let body = json!({"code":input, "code_verifier":verifier, "code_challenge_method":"S256"});
            post("https://openrouter.ai/api/v1/auth/keys", "application/json", body.to_string())
        }
        Ticket::Device { client, code, next, .. } => {
            if !input.is_empty() { return Err("invalid_code"); }
            let wait = next.saturating_duration_since(Instant::now());
            if !wait.is_zero() {
                let seconds = wait.as_secs() + u64::from(wait.subsec_nanos() != 0);
                return Ok(pending.wait(core, ticket, seconds));
            }
            post(http::HF_TOKEN, FORM, http::form_body(&[("grant_type", DEVICE_GRANT), ("device_code", code), ("client_id", client)]))
        }
    };
    let hf = pending.provider.auth == Auth::HuggingFace;
    pending.reserve(core);
    drop(acc);
    let issued = now_ms();
    let result = send(core, &req).and_then(|r| response(r, hf));
    let mut acc = core.accounts();
    let mut pending = Pending::take(core, &acc, pid, flow, true)?;
    if let Ticket::Device { interval, next, .. } = &mut ticket {
        if matches!(result, Err("pending" | "slow_down")) {
            if matches!(result, Err("slow_down")) { *interval += 5; }
            let seconds = *interval;
            *next = Instant::now() + Duration::from_secs(seconds);
            return Ok(pending.wait(core, ticket, seconds));
        }
    }
    let mut body = result?;
    if hf {
        if body.get("scope").is_some_and(|s| s != "inference-api")
            || body.get("token_type").is_some_and(|v| !v.as_str().is_some_and(|s| s.eq_ignore_ascii_case("bearer")))
        {
            return Err("auth");
        }
        if let Some(ttl) = body.get("expires_in") {
            let end = ttl.as_i64().and_then(|s| s.checked_mul(1000)).and_then(|ms| issued.checked_add(ms)).ok_or("provider")?;
            if end <= now_ms() { return Err("auth"); }
            pending.provider.expires_ms = Some(end);
        }
    }
    let Value::String(key) = body[if hf { "access_token" } else { "key" }].take() else { return Err("provider") };
    if !valid_secret(&key) { return Err("provider"); }
    pending.provider.key = key;
    save(core, &mut acc, pid, &pending.provider)
}

pub(super) fn cancel(core: &Core, profile: &Profile, data: &Value) -> Result<Value, &'static str> {
    let flow = data["flow"].as_str().ok_or("invalid_input")?;
    let _ = lock(&core.writer_oauth).take_if(|p| p.flow == flow && p.snapshot.session == profile.session);
    Ok(json!({"ok":true}))
}

#[cfg(test)]
mod tests {
    use std::collections::VecDeque;
    use std::sync::Mutex;

    use super::*;
    use crate::http::{NetError, Transport};

    const PID: &str = "0123456789abcdef";
    const TOKEN: &str = "synthetic-hf-token";

    struct DeviceServer(Mutex<VecDeque<Response>>);

    impl Transport for DeviceServer {
        fn execute(&self, _: &Request) -> Result<Response, NetError> {
            panic!("used school transport")
        }

        fn private_post(&self, req: &Request) -> Result<Response, NetError> {
            assert_eq!(req.header_value("Cookie"), None);
            if req.url == format!("{HUGGING_FACE}/chat/completions") {
                assert_eq!(req.header_value("Authorization"), Some("Bearer synthetic-hf-token"));
                return Ok(Response::new(401, "application/json", TOKEN));
            }
            assert_eq!(req.header_value("Authorization"), None);
            assert_eq!(req.header_value("Content-Type"), Some(FORM));
            if req.url == http::HF_DEVICE {
                let body = json!({"user_code":"ABCD-EFGH","verification_uri":"https://huggingface.co/activate",
                    "device_code":"native+secret&only","interval":7,"expires_in":300});
                return Ok(Response::new(200, "application/json", body.to_string()));
            }
            assert_eq!(req.url, http::HF_TOKEN);
            let form = std::str::from_utf8(req.body.as_ref().unwrap()).unwrap();
            let fields: Vec<_> = form.split('&').collect();
            assert_eq!(fields.len(), 3);
            assert!(fields.contains(&"grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Adevice_code"));
            assert!(fields.contains(&"client_id=client-id") && fields.contains(&"device_code=native%2Bsecret%26only"));
            Ok(lock(&self.0).pop_front().expect("replayed device code"))
        }
    }

    fn allow_poll(core: &Core) {
        let mut slot = lock(&core.writer_oauth);
        let Some(Ticket::Device { next, .. }) = &mut slot.as_mut().unwrap().ticket else { panic!("no device code") };
        *next = Instant::now();
    }

    #[test]
    fn device_polling_deadlines_backoff_and_credential_lifetime() {
        let dir = std::env::temp_dir().join(format!("baka-device-{}", random_hex(16)));
        let failure = |error| Response::new(400, "application/json", json!({"error":error,"error_description":TOKEN}).to_string());
        let approved = json!({"access_token":TOKEN, "token_type":"Bearer", "scope":"inference-api", "expires_in":3600});
        let replies = VecDeque::from([
            failure("authorization_pending"), failure("slow_down"), failure("authorization_pending"),
            Response::new(200, "application/json", approved.to_string()), failure("access_denied"), failure("expired_token"),
            failure("invalid_client"), Response::new(200, "application/json", json!({"access_token":TOKEN,"scope":"profile"}).to_string()),
        ]);
        let core = Core::new(&dir, &[3;32], Box::new(DeviceServer(Mutex::new(replies)))).unwrap();
        *core.accounts() = serde_json::from_value(json!({"active":PID, "profiles":[
            {"id":PID, "url":"https://school.example", "username":"test", "name":"Name", "userType":"student"}
        ]})).unwrap();
        lock(&core.settings).insert("mod.excuseWriter".into(), json!(true));
        let begin = || run(&core, "oauthStart", PID, &json!({"baseUrl":HUGGING_FACE, "model":"notes", "clientId":"client-id"})).unwrap();
        let poll = |s: &Value| run(&core, "oauthFinish", PID, &json!({"flow":s["flow"], "code":""}));
        let s = begin();
        assert_eq!(s, json!({"ok":true, "url":"https://huggingface.co/activate", "userCode":"ABCD-EFGH","flow":s["flow"],"interval":7}));
        assert_eq!(poll(&s).unwrap()["error"], "pending");
        for interval in [7, 12, 12] {
            allow_poll(&core);
            assert_eq!(poll(&s).unwrap(), json!({"ok":false,"error":"pending","interval":interval}));
            assert_eq!(poll(&s).unwrap()["error"], "pending");
        }
        allow_poll(&core);
        let saved = poll(&s).unwrap();
        assert_eq!(saved, json!({"ok":true, "auth":"oauth", "hasKey":true, "baseUrl":HUGGING_FACE, "model":"notes"}));
        assert_eq!(poll(&s), Err("expired"));
        let disk = std::fs::read_to_string(dir.join("accounts.json")).unwrap();
        assert!(!disk.contains(TOKEN) && !disk.contains("native+secret"));
        let input = json!({"baseUrl":HUGGING_FACE, "model":"notes", "language":"English", "subject":"self", "consent":true});
        assert_eq!(run(&core, "generate", PID, &input), Err("auth"));
        let redirect = json!({"baseUrl":OPENROUTER, "model":"notes", "key":""});
        assert_eq!(run(&core, "save", PID, &redirect), Err("key_required"));
        for error in ["denied", "expired", "invalid_client", "auth"] {
            let flow = begin();
            allow_poll(&core);
            assert_eq!(poll(&flow), Err(error));
            assert_eq!(poll(&flow), Err("expired"));
            assert_eq!(run(&core, "status", PID, &json!({})).unwrap(), saved);
        }
        let expired = begin();
        lock(&core.writer_oauth).as_mut().unwrap().expires = Instant::now();
        assert_eq!(poll(&expired), Err("expired"));
        let slept = begin();
        lock(&core.writer_oauth).as_mut().unwrap().expires_ms = now_ms();
        assert_eq!(poll(&slept), Err("expired"));
        let mut provider = Provider { auth:Auth::HuggingFace, base_url:HUGGING_FACE.into(), model:"notes".into(),
            key:TOKEN.into(), expires_ms:Some(now_ms()) };
        assert_eq!(request(&provider, "student", &input), Err("auth"));
        provider.expires_ms = None;
        provider.base_url = OPENROUTER.into();
        let mut wrong_host = input;
        wrong_host["baseUrl"] = json!(OPENROUTER);
        assert_eq!(request(&provider, "student", &wrong_host), Err("auth"));
        std::fs::remove_dir_all(dir).unwrap();
    }
}
