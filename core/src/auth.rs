use std::sync::{Arc, Mutex};

use serde_json::{Value, json};

use crate::accounts::{Profile, profile_id};
use crate::http::{self, Request, Transport, form_body};
use crate::{Core, Sent, canon, directory, lock, now_ms};

pub const MIN_API_VERSION: &str = "3.20.0";
const EXPIRY_MARGIN_S: i64 = 30;

#[derive(Clone, Default)]
pub struct Session(Arc<Mutex<Token>>);

impl std::fmt::Debug for Session {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("Session")
    }
}

// A new login has a new session even when the school reuses the same profile ID.
impl PartialEq for Session {
    fn eq(&self, other: &Self) -> bool {
        Arc::ptr_eq(&self.0, &other.0)
    }
}

impl Session {
    pub(crate) fn emergency_key(&self) -> Option<String> {
        lock(&self.0).emergency_key.clone()
    }

    pub(crate) fn set_emergency_key(&self, key: Option<String>) {
        lock(&self.0).emergency_key = key;
    }

    pub(crate) fn reject(&self, stale: &str) {
        let mut token = lock(&self.0);
        if token.access.as_deref() == Some(stale) {
            token.access = None;
        }
    }
}

#[derive(Default)]
struct Token {
    access: Option<String>,
    expires_ms: i64,
    emergency_key: Option<String>,
}

impl Token {
    fn valid(&self) -> Option<&str> {
        self.access.as_deref().filter(|_| now_ms() < self.expires_ms)
    }

    fn set(&mut self, tokens: &Tokens) {
        self.access = Some(tokens.access.clone());
        self.expires_ms = now_ms() + (tokens.expires_in - EXPIRY_MARGIN_S).max(0) * 1000;
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum TokenError {
    Unavailable(String),
    AuthRequired,
}

impl TokenError {
    pub(crate) fn into_sent(self) -> Sent {
        match self {
            TokenError::Unavailable(e) => Sent::Unavailable(e),
            TokenError::AuthRequired => Sent::AuthRequired(401),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Renew {
    Refresh,
    Relogin,
}

#[derive(Debug)]
pub(crate) struct Tokens {
    access: String,
    refresh: Option<String>,
    expires_in: i64,
    api_version: Option<String>,
}

#[derive(Debug)]
pub(crate) enum GrantError {
    InvalidGrant(String),
    Network(String),
    Server(u16),
    Rejected(u16, String),
}

pub(crate) fn grant(t: &dyn Transport, base: &str, form: &[(&str, &str)]) -> Result<Tokens, GrantError> {
    let mut pairs = vec![("client_id", "ANDR")];
    pairs.extend_from_slice(form);
    let req = Request::new("POST", &format!("{base}/api/login"))
        .header("Content-Type", "application/x-www-form-urlencoded")
        .header("Accept", "application/json")
        .body(form_body(&pairs).into_bytes());
    let resp = http::send(t, &req).map_err(|e| GrantError::Network(e.to_string()))?;
    let parsed: Option<Value> = serde_json::from_slice(&resp.body).ok();
    let field = |name: &str| parsed.as_ref().and_then(|v| v.get(name)).and_then(Value::as_str).map(str::to_string);
    match resp.status {
        200 => {
            let access = field("access_token").filter(|a| !a.is_empty()).ok_or_else(|| {
                GrantError::Rejected(200, "token response without access_token".into())
            })?;
            let expires_in = parsed.as_ref().and_then(|v| v.get("expires_in")).and_then(Value::as_i64).unwrap_or(3600);
            Ok(Tokens {
                access,
                refresh: field("refresh_token").filter(|r| !r.is_empty()),
                expires_in,
                api_version: field("bak:ApiVersion"),
            })
        }
        s if s >= 500 => Err(GrantError::Server(s)),
        s => {
            let desc = field("error_description").unwrap_or_else(|| resp.text());
            if field("error").as_deref() == Some("invalid_grant") {
                Err(GrantError::InvalidGrant(desc))
            } else {
                Err(GrantError::Rejected(s, desc))
            }
        }
    }
}

pub(crate) fn access_token(core: &Core, profile: &Profile) -> Result<String, TokenError> {
    let mut s = lock(&profile.session.0);
    if let Some(t) = s.valid() {
        return Ok(t.to_string());
    }
    refresh_locked(core, profile, &mut s)
}

/// called after a 401 with the token that failed so concurrent callers renew only once
pub(crate) fn renew(core: &Core, profile: &Profile, stale: &str, mode: Renew) -> Result<String, TokenError> {
    let mut s = lock(&profile.session.0);
    if let Some(t) = s.valid() {
        if t != stale {
            return Ok(t.to_string());
        }
    }
    s.access = None;
    match mode {
        Renew::Refresh => refresh_locked(core, profile, &mut s),
        Renew::Relogin => relogin_locked(core, profile, &mut s),
    }
}

fn secret(core: &Core, profile: &Profile, refresh: bool) -> Result<Option<String>, TokenError> {
    let acc = core.accounts();
    let pid = &profile.id;
    if !acc.current(profile) || acc.get(pid).is_some_and(|p| p.auth_required) {
        return Err(TokenError::AuthRequired);
    }
    if profile.one_time {
        return Ok(None);
    }
    Ok(acc.secrets.get(pid).and_then(|sec| {
        let (key, value) = if refresh {
            ("refreshToken", &sec.refresh_token)
        } else {
            ("password", &sec.password)
        };
        core.vault().open(pid, key, value.as_deref()?)
    }))
}

fn refresh_locked(core: &Core, profile: &Profile, s: &mut Token) -> Result<String, TokenError> {
    if let Some(rt) = secret(core, profile, true)? {
        match grant(core.transport(), &profile.url, &[("grant_type", "refresh_token"), ("refresh_token", &rt)]) {
            Ok(tokens) => return store(core, profile, s, tokens),
            Err(GrantError::Network(e)) => return Err(TokenError::Unavailable(e)),
            Err(GrantError::Server(st)) => return Err(TokenError::Unavailable(format!("server error {st}"))),
            Err(GrantError::InvalidGrant(_) | GrantError::Rejected(..)) => forget_refresh(core, profile, false),
        }
    }
    relogin_locked(core, profile, s)
}

fn relogin_locked(core: &Core, profile: &Profile, s: &mut Token) -> Result<String, TokenError> {
    let Some(password) = secret(core, profile, false)? else {
        forget_refresh(core, profile, true);
        return Err(TokenError::AuthRequired);
    };
    let form = [("grant_type", "password"), ("username", profile.username.as_str()), ("password", password.as_str())];
    match grant(core.transport(), &profile.url, &form) {
        Ok(tokens) => store(core, profile, s, tokens),
        Err(GrantError::InvalidGrant(_)) => {
            forget_refresh(core, profile, true);
            Err(TokenError::AuthRequired)
        }
        Err(GrantError::Network(e)) => Err(TokenError::Unavailable(e)),
        Err(GrantError::Server(st)) => Err(TokenError::Unavailable(format!("server error {st}"))),
        Err(GrantError::Rejected(st, msg)) if !(400..500).contains(&st) => {
            Err(TokenError::Unavailable(format!("login rejected {st}: {msg}")))
        }
        Err(GrantError::Rejected(..)) => Err(TokenError::AuthRequired),
    }
}

/// Persist the single-use token before handing out a new access token.
fn store(core: &Core, profile: &Profile, s: &mut Token, tokens: Tokens) -> Result<String, TokenError> {
    let mut acc = core.accounts();
    if profile.one_time || !acc.current(profile) {
        return Err(TokenError::AuthRequired);
    }
    let pid = &profile.id;
    let sealed = tokens.refresh.as_deref().map(|r| core.vault().seal(pid, "refreshToken", r));
    acc.secrets.entry(pid.clone()).or_default().refresh_token = sealed;
    if let Some(p) = acc.get_mut(pid) {
        p.auth_required = false;
        if tokens.api_version.is_some() {
            p.api_version = tokens.api_version.clone();
        }
    }
    core.save_accounts(&acc).map_err(TokenError::Unavailable)?;
    s.set(&tokens);
    Ok(tokens.access)
}

fn forget_refresh(core: &Core, profile: &Profile, auth_required: bool) {
    let mut acc = core.accounts();
    if !acc.current(profile) {
        return;
    }
    if let Some(p) = acc.get_mut(&profile.id) {
        p.auth_required = auth_required;
    }
    if !profile.one_time {
        if let Some(sec) = acc.secrets.get_mut(&profile.id) {
            sec.refresh_token = None;
        }
        let _ = core.save_accounts(&acc);
    }
}

pub fn version_at_least(version: &str, min: &str) -> bool {
    let parts = |v: &str| -> Vec<u64> { v.trim().split('.').map(|p| p.trim().parse().unwrap_or(0)).collect() };
    let (a, b) = (parts(version), parts(min));
    for i in 0..a.len().max(b.len()) {
        let (x, y) = (a.get(i).copied().unwrap_or(0), b.get(i).copied().unwrap_or(0));
        if x != y {
            return x > y;
        }
    }
    true
}

const NO_SERVER: &str = "Nepodařilo se kontaktovat školní server. Zkontrolujte svoje připojení k internetu.";
const SERVER_ERROR: &str = "Došlo k vnitřní chybě serveru. Zkuste to prosím později.";

fn login_error(code: &str, message: impl Into<String>) -> Value {
    json!({"ok": false, "error": code, "message": message.into()})
}

fn check_version(t: &dyn Transport, url: &str) -> Result<String, Value> {
    let req = Request::new("GET", &format!("{url}{}", canon::API_VERSION)).header("Accept", "application/json");
    let resp = http::send(t, &req).map_err(|_| login_error("network", NO_SERVER))?;
    if resp.status >= 500 {
        return Err(login_error("server", SERVER_ERROR));
    }
    let version = (resp.status == 200)
        .then(|| serde_json::from_slice::<Value>(&resp.body).ok())
        .flatten()
        .and_then(|v| v.get("ApiVersion").and_then(Value::as_str).map(str::to_string));
    let Some(version) = version else {
        return Err(login_error("bad_url", "Neplatná adresa školy"));
    };
    if !version_at_least(&version, MIN_API_VERSION) {
        return Err(login_error(
            "old_server",
            "Škola nemá nainstalovanou aktuální verzi systému. Prosím, obraťte se na školu.",
        ));
    }
    Ok(version)
}

pub fn login(core: &Core, url: &str, username: &str, password: &str, school_name: Option<&str>, one_time: bool) -> Value {
    let revision = core.accounts().revision;
    let Some(url) = directory::normalize_school_url(url) else {
        return login_error("bad_url", "Neplatná adresa školy");
    };
    let username = username.trim();
    if username.is_empty() || password.is_empty() {
        let msg = if username.is_empty() { "Vyplňte uživatelské jméno" } else { "Vyplňte heslo" };
        return login_error("invalid_grant", msg);
    }
    let t = core.transport();
    let version = match check_version(t, &url) {
        Ok(v) => v,
        Err(e) => return e,
    };
    let form = [("grant_type", "password"), ("username", username), ("password", password)];
    let tokens = match grant(t, &url, &form) {
        Ok(tokens) => tokens,
        Err(GrantError::InvalidGrant(desc)) => {
            let msg = if desc.trim().is_empty() { "Vložili jste špatné jméno nebo heslo.".to_string() } else { desc };
            return login_error("invalid_grant", msg);
        }
        Err(GrantError::Network(_)) => return login_error("network", NO_SERVER),
        Err(GrantError::Server(_)) => return login_error("server", SERVER_ERROR),
        Err(GrantError::Rejected(..)) => {
            return login_error("server", "Váš požadavek nelze nyní zpracovat. Zkuste to prosím později.");
        }
    };
    let req = Request::new("GET", &format!("{url}{}", canon::USER))
        .header("Accept", "application/json")
        .header("Authorization", &format!("Bearer {}", tokens.access));
    let resp = match http::send(t, &req) {
        Ok(r) => r,
        Err(_) => return login_error("network", NO_SERVER),
    };
    let user = (resp.status == 200).then(|| serde_json::from_slice::<Value>(&resp.body).ok()).flatten();
    let Some(user) = user else {
        return login_error("server", "Chyba serveru během ověřování.");
    };
    let Some(uid) = user.get("UserUID").and_then(Value::as_str).filter(|u| !u.is_empty()) else {
        return login_error("server", "Nesprávně formátovaná odpověď přijata od serveru.");
    };
    let text = |v: Option<&Value>| v.and_then(Value::as_str).map(str::trim).filter(|s| !s.is_empty()).map(str::to_string);
    let mut acc = core.accounts();
    if acc.revision != revision {
        return login_error("session_changed", "");
    }
    let saved_id = profile_id(&url, uid);
    let pid = if one_time {
        match &acc.temporary {
            Some(p) if p.url == url && p.user_uid == uid => p.id.clone(),
            _ => loop {
                let id = crate::random_hex(8);
                if id != saved_id && acc.get(&id).is_none() {
                    break id;
                }
            },
        }
    } else {
        saved_id
    };
    let mut token = Token::default();
    token.set(&tokens);
    let server_school = text(user.get("SchoolOrganizationName")).filter(|s| s.to_lowercase() != "název školy");
    let mut profile = Profile {
        id: pid.clone(),
        url: url.clone(),
        username: username.to_string(),
        name: String::new(),
        class_name: None,
        user_type: "student".into(),
        school_name: server_school.or_else(|| school_name.map(str::trim).filter(|s| !s.is_empty()).map(str::to_string)),
        student_id: None,
        user_uid: uid.to_string(),
        api_version: tokens.api_version.clone().or(Some(version)),
        auth_required: false,
        students: Vec::new(),
        semester_id: None,
        one_time,
        session: Session(Arc::new(Mutex::new(token))),
    };
    profile.apply_user(&user);
    if one_time {
        if !acc.temporary.as_ref().is_some_and(|p| p.id == pid) {
            core.clear_guest(&mut acc);
        }
        acc.temporary = Some(profile.clone());
    } else {
        let mut next = acc.clone();
        next.temporary = None;
        next.upsert(profile.clone());
        let secrets = next.secrets.entry(pid.clone()).or_default();
        secrets.password = Some(core.vault().seal(&pid, "password", password));
        secrets.refresh_token = tokens.refresh.as_deref().map(|r| core.vault().seal(&pid, "refreshToken", r));
        next.active = Some(pid.clone());
        if let Err(e) = core.save_accounts(&next) {
            return login_error("server", e);
        }
        core.clear_guest(&mut acc);
        *acc = next;
        let _ = crate::cache::write(core.data_dir(), &pid, "GET", canon::USER, "", 200, &resp.text(), now_ms());
    }
    acc.revision += 1;
    json!({"ok": true, "profile": profile.to_json(true)})
}

#[cfg(test)]
mod tests {
    use super::version_at_least;

    #[test]
    fn versions() {
        assert!(version_at_least("3.52.1", "3.20.0"));
        assert!(version_at_least("3.20", "3.20.0"));
        assert!(!version_at_least("3.19.9", "3.20.0"));
        assert!(version_at_least("4.0", "3.20.0"));
    }
}
