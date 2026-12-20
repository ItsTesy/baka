mod common;

use std::fs;
use std::sync::{Arc, Mutex, Weak};

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use sha2::{Digest, Sha256};
use baka_core::Core;
use baka_core::accounts::{Accounts, Vault};
use baka_core::http::{NetError, Request, Response, Transport};
use common::*;
use serde_json::{Value, json};

const PROFILE_ID: &str = "0123456789abcdef";
const OTHER_ID: &str = "fedcba9876543210";
const URL: &str = "https://notes.example:8443/openai/v1";
const TOKEN: &str = "synthetic-provider-token";
const OR: &str = "https://openrouter.ai/api/v1";
const HF: &str = "https://router.huggingface.co/v1";
const PKCE_KEY: &str = "synthetic-openrouter-key";
const NOTES: &str = "Dobrý den,\nomlouvám nepřítomnost.\nObdobí: {period}\nDůvod: {reason}";

fn config(url: &str, key: &str) -> Value {
    json!({"baseUrl": url, "model": "notes-small", "key": key})
}

fn input(subject: &str) -> Value {
    json!({"baseUrl": URL, "model": "notes-small", "subject": subject, "language": "Czech", "consent": true})
}

fn writer(core: &Core, action: &str, data: Value) -> Value {
    cmd(core, json!({"cmd": "excuseWriter", "pid": core.active_profile_id().unwrap(), "action": action, "data": data}))
}

fn set(core: &Core, key: &str, value: bool) {
    assert_eq!(cmd(core, json!({"cmd":"setSetting", "key":key, "value":value}))["ok"], true);
}

#[test]
fn credentials_are_profile_bound_and_never_reused_at_a_different_base() {
    let (server, core, dir) = setup("writer");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_owned();
    let before = server.requests().len();
    assert_eq!(writer(&core, "save", config(URL, TOKEN))["error"], "disabled");
    set(&core, "mod.excuseWriter", true);
    let empty = json!({"ok":true, "baseUrl":"", "model":"", "hasKey":false, "auth":"key"});
    assert_eq!(writer(&core, "status", json!({})), empty);
    let saved = json!({"ok":true, "baseUrl":URL, "model":"notes-small", "hasKey":true, "auth":"key"});
    assert_eq!(writer(&core, "save", config(URL, TOKEN)), saved);
    let file = dir.join("accounts.json");
    let mut legacy = Accounts::load(&file).unwrap();
    let old = Vault::new(&KEY).unwrap().seal(&pid, "excuseWriter", &config(URL, TOKEN).to_string());
    legacy.secrets.get_mut(&pid).unwrap().excuse_writer = Some(old);
    legacy.save(&file).unwrap();
    let core = core_at(&dir, &server);
    assert_eq!(writer(&core, "status", json!({})), saved);
    for key in ["mod.privacy", "mod.safeMode"] {
        set(&core, key, true);
        assert_eq!(writer(&core, "status", json!({}))["error"], "disabled");
        set(&core, key, false);
    }
    let other = "https://notes.example:8443/other/v1";
    assert_eq!(writer(&core, "save", config(other, ""))["error"], "key_required");
    assert_eq!(writer(&core, "save", config(URL, "")), saved);
    let accounts = Accounts::load(&file).unwrap();
    let sealed = accounts.secrets[&pid].excuse_writer.as_deref().unwrap();
    assert!(Vault::new(&KEY).unwrap().open("0000000000000000", "excuseWriter", sealed).is_none());
    for text in [fs::read_to_string(&file).unwrap(), core.settings().to_string(), cmd(&core, json!({"cmd":"profiles"})).to_string()] {
        assert!(!text.contains(URL) && !text.contains("notes-small") && !text.contains(TOKEN));
    }
    fs::rename(&file, dir.join("backup")).unwrap();
    fs::create_dir(&file).unwrap();
    assert_eq!(writer(&core, "clear", json!({}))["error"], "save_failed");
    assert_eq!(writer(&core, "status", json!({})), saved);
    fs::remove_dir(&file).unwrap();
    assert_eq!(writer(&core, "clear", json!({})), empty);
    assert_eq!(writer(&core, "save", config(other, ""))["hasKey"], false);
    assert_eq!(server.requests().len(), before);
    let guest = cmd(&core, json!({"cmd":"login", "url":BASE, "username":USERNAME, "password":PASSWORD, "oneTime":true}));
    assert_eq!(guest["ok"], true);
    assert_eq!(writer(&core, "save", config(URL, TOKEN))["error"], "profile_changed");
    assert_eq!(cmd(&core, json!({"cmd":"excuseWriter", "pid":pid, "action":"status", "data":{}}))["error"], "profile_changed");
    cmd(&core, json!({"cmd":"endOneTime"}));
    assert_eq!(cmd(&core, json!({"cmd":"removeProfile", "pid":pid})), true);
    assert!(!Accounts::load(&file).unwrap().secrets.contains_key(&pid));
}

struct Provider<F>(F);

impl<F: Fn(&Request) -> Response + Send + Sync> Transport for Provider<F> {
    fn execute(&self, _: &Request) -> Result<Response, NetError> {
        panic!("writer used school transport")
    }

    fn private_post(&self, req: &Request) -> Result<Response, NetError> {
        Ok((self.0)(req))
    }
}

fn configured(role: &str, key: &str, reply: impl Fn(&Request) -> Response + Send + Sync + 'static) -> Core {
    let dir = temp_dir("writer-provider");
    let profile = json!({"id":PROFILE_ID, "url":BASE, "username":USERNAME, "name":"private name", "userType":role});
    let mut other = profile.clone();
    other["id"] = json!(OTHER_ID);
    fs::write(dir.join("accounts.json"), json!({"active":PROFILE_ID, "profiles":[profile, other]}).to_string()).unwrap();
    let core = Core::new(dir, &KEY, Box::new(Provider(reply))).unwrap();
    set(&core, "mod.excuseWriter", true);
    assert_eq!(writer(&core, "save", config(URL, key))["ok"], true);
    core
}

fn template() -> Value {
    json!({"note": NOTES, "lessons":"vyučovací hodiny", "reasons":["nemoc", "návštěva lékaře", "rodinné důvody", "zpoždění spoje"]})
}

fn content(text: &str) -> Response {
    let body = json!({"choices":[{"message":{"role":"assistant", "content":text},"finish_reason":"stop"}]});
    Response::new(200, "application/json", body.to_string())
}

fn note() -> Response {
    content(&template().to_string())
}

#[test]
fn only_language_and_authorized_voice_are_variable_in_the_prompt() {
    for (role, subject, phrase) in [("student", "self", "my own"), ("parent", "child", "my child"),
        ("Parents", "daughter", "my daughter"), ("parents", "son", "my son")] {
        let key = if subject == "self" { TOKEN } else { "" };
        let core = configured(role, key, move |req| {
            assert_eq!(req.url, format!("{URL}/chat/completions"));
            assert_eq!(req.method, "POST");
            assert_eq!(req.header_value("Authorization"), (!key.is_empty()).then_some("Bearer synthetic-provider-token"));
            assert_eq!(req.header_value("Cookie"), None);
            let body: Value = serde_json::from_slice(req.body.as_ref().unwrap()).unwrap();
            assert_eq!(body["model"], "notes-small");
            let system = body["messages"][0]["content"].as_str().unwrap();
            for phrase in [phrase, "{period}", "{reason}", "illness", "medical appointment", "family reasons", "transport delay"] {
                assert!(system.contains(phrase));
            }
            for private in ["private name", BASE, USERNAME, TOKEN, PROFILE_ID] {
                assert!(!body.to_string().contains(private));
            }
            assert_eq!(body.as_object().unwrap().len(), 2);
            assert_eq!(body["messages"].as_array().unwrap().len(), 2);
            let facts: Value = serde_json::from_str(body["messages"][1]["content"].as_str().unwrap()).unwrap();
            assert_eq!(facts, json!({"language":"Czech"}));
            if subject == "self" { return note(); }
            let mut spaced = template();
            spaced["note"] = json!(format!("  {NOTES}\r\n"));
            spaced["lessons"] = json!(" vyučovací hodiny ");
            spaced["reasons"][0] = json!(" nemoc ");
            content(&format!("\n```json\n{spaced}\n```  "))
        });
        let mut expected = template();
        expected["ok"] = json!(true);
        assert_eq!(writer(&core, "generate", input(subject)), expected);
        let wrong = if role == "student" { "daughter" } else { "self" };
        assert_eq!(writer(&core, "generate", input(wrong))["error"], "invalid_input");
    }
}

#[test]
fn invalid_inputs_or_stale_provider_cannot_start_a_request() {
    let core = configured("student", TOKEN, |_| panic!("unexpected post"));
    for url in ["http://notes.example", "https://", "https:///v1", "https://a@example.test", "https://example.test?x",
        "https://example.test/#x", "https://host:99999/v1", "https://bad..host", "https://host\\bad", "https://host/v1/..",
        "https://host/%2f", "https://host/chat/completions/", "https://host/\nnext"] {
        assert_eq!(writer(&core, "save", config(url, TOKEN))["error"], "invalid_url", "{url}");
    }
    assert_eq!(writer(&core, "save", config(URL, "a\r\nb"))["error"], "invalid_key");
    for field in ["from", "to", "reason", "lessonFrom", "lessonTo", "studentName", "draft", "school", "selectedReason"] {
        let mut data = input("self");
        data[field] = json!("private");
        assert_eq!(writer(&core, "generate", data)["error"], "invalid_input", "{field}");
    }
    for value in [json!("Czech\nnew"), json!(""), json!("Czech 2028"), json!("A".repeat(51))] {
        let mut data = input("self");
        data["language"] = value;
        assert_eq!(writer(&core, "generate", data)["error"], "invalid_input");
    }
    for value in [json!(false), json!("true"), Value::Null] {
        let mut data = input("self");
        data["consent"] = value;
        assert_eq!(writer(&core, "generate", data)["error"], "invalid_input");
    }
    let mut data = input("self");
    data.as_object_mut().unwrap().remove("consent");
    assert_eq!(writer(&core, "generate", data)["error"], "invalid_input");
    for field in ["baseUrl", "model"] {
        let mut data = input("self");
        data[field] = json!("other");
        assert_eq!(writer(&core, "generate", data)["error"], "not_configured");
    }
    let file = core.data_dir().join("accounts.json");
    let mut accounts = Accounts::load(&file).unwrap();
    accounts.profiles[0].auth_required = true;
    accounts.save(&file).unwrap();
    let locked = Core::new(core.data_dir(), &KEY, Box::new(Provider(|_: &Request| -> Response {
        panic!("expired account posted")
    }))).unwrap();
    assert_eq!(writer(&locked, "generate", input("self"))["error"], "disabled");
    assert_eq!(start(&locked, OR, "")["error"], "disabled");
    for role in ["controller", "teacher"] {
        let core = configured(role, TOKEN, |_| panic!("unauthorized post"));
        for subject in ["child", "self"] {
            assert_eq!(writer(&core, "generate", input(subject))["error"], "invalid_input");
        }
    }
}

#[test]
fn malformed_or_refused_provider_responses_never_expose_error_bodies() {
    let reply = Arc::new(Mutex::new(note()));
    let pending = reply.clone();
    let core = configured("student", TOKEN, move |_| pending.lock().unwrap().clone());
    for (status, error) in [(301, "provider"), (401, "auth"), (403, "auth"), (429, "limit"), (500, "provider")] {
        *reply.lock().unwrap() = Response::new(status, "text/plain", TOKEN);
        assert_eq!(writer(&core, "generate", input("self")), json!({"ok":false, "error":error}));
    }
    for raw in ["not json", "{}", r#"{"choices":[{"message":{"content":[]}}]}"#,
        r#"{"choices":[{"message":{"content":" "}}]}"#, r#"{"choices":[{"message":{"content":"synthetic-provider-token"}}]}"#,
        r#"{"choices":[{"message":{"content":"partial"},"finish_reason":"length"}]}"#] {
        *reply.lock().unwrap() = Response::new(200, "application/json", raw);
        assert_eq!(writer(&core, "generate", input("self")), json!({"ok":false, "error":"response"}));
    }
    for (field, value) in [
        ("note", json!(NOTES.replace("{period}", "{{period}}"))),
        ("note", json!(NOTES.replace("{reason}", "{period}"))),
        ("note", json!(NOTES.replace("Důvod: ", ""))),
        ("note", json!(format!("{NOTES}\n2028-03-15"))),
        ("note", json!(format!("{NOTES}\n[signature]"))),
        ("note", json!(format!("{NOTES}\n{{name}}"))),
        ("note", json!(format!("{NOTES}\n{TOKEN}"))),
        ("lessons", json!(TOKEN)), ("lessons", json!("lines\nnot a label")),
        ("lessons", json!("x".repeat(200))), ("name", json!("private")),
        ("reasons", json!(["a","b","c"])), ("reasons", json!(["a","b","c",""])),
        ("reasons", json!(["a","b","c",TOKEN])), ("reasons", json!(["a","b","c","{reason}"])),
        ("reasons", json!(["a","b","c","a"])), ("reasons", json!(["a","b","c","d","e"])),
    ] {
        let mut t = template();
        t[field] = value;
        *reply.lock().unwrap() = content(&t.to_string());
        assert_eq!(writer(&core, "generate", input("self")), json!({"ok":false, "error":"response"}), "{t}");
    }
    for text in [format!("Here is your note: {}", template()), format!("```json\n{}\n```junk", template()),
        template().to_string().replace("nemoc", "synthetic-\\u0070rovider-token")] {
        *reply.lock().unwrap() = content(&text);
        assert_eq!(writer(&core, "generate", input("self"))["error"], "response");
    }
}

#[test]
fn removed_profile_cannot_receive_an_inflight_draft() {
    let core = Arc::new_cyclic(|owner: &Weak<Core>| {
        let owner = owner.clone();
        configured("student", TOKEN, move |_| {
            let core = owner.upgrade().unwrap();
            assert_eq!(cmd(&core, json!({"cmd":"removeProfile", "pid":core.active_profile_id()})), true);
            note()
        })
    });
    assert_eq!(writer(&core, "generate", input("self"))["error"], "profile_changed");
}

#[test]
fn late_template_respects_provider_and_privacy_changes() {
    for disable in [false, true] {
        let core = Arc::new_cyclic(|owner: &Weak<Core>| {
            let owner = owner.clone();
            configured("student", TOKEN, move |_| {
                let core = owner.upgrade().unwrap();
                if disable {
                    set(&core, "mod.privacy", true);
                } else {
                    assert_eq!(writer(&core, "save", config(URL, "new-key"))["ok"], true);
                }
                note()
            })
        });
        let error = if disable { "disabled" } else { "not_configured" };
        assert_eq!(writer(&core, "generate", input("self"))["error"], error);
    }
}

fn start(core: &Core, base: &str, client: &str) -> Value {
    writer(core, "oauthStart", json!({"baseUrl":base, "model":"notes-small", "clientId":client}))
}

fn finish(core: &Core, start: &Value, code: &str) -> Value {
    writer(core, "oauthFinish", json!({"flow":start["flow"], "code":code}))
}

fn cancel(core: &Core, start: &Value) {
    assert_eq!(writer(core, "oauthCancel", json!({"flow":start["flow"]})), json!({"ok":true}));
}

#[test]
fn pkce_binds_the_pasted_code_to_one_encrypted_provider() {
    let challenge = Arc::new(Mutex::new(String::new()));
    let expected = challenge.clone();
    let core = configured("student", TOKEN, move |req| {
        assert_eq!(req.method, "POST");
        assert_eq!(req.header_value("Cookie"), None);
        assert_eq!(req.header_value("Content-Type"), Some("application/json"));
        let body: Value = serde_json::from_slice(req.body.as_ref().unwrap()).unwrap();
        if req.url == format!("{OR}/chat/completions") {
            assert_eq!(req.header_value("Authorization"), Some("Bearer synthetic-openrouter-key"));
            assert!(!body.to_string().contains(PKCE_KEY));
            return note();
        }
        assert_eq!(req.url, format!("{OR}/auth/keys"));
        assert_eq!(req.header_value("Authorization"), None);
        let verifier = body["code_verifier"].as_str().unwrap();
        assert_eq!(body, json!({"code":"one-use", "code_verifier":verifier, "code_challenge_method":"S256"}));
        assert_eq!(URL_SAFE_NO_PAD.decode(verifier).unwrap().len(), 32);
        assert_eq!(URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes())), *expected.lock().unwrap());
        Response::new(200, "application/json", json!({"key":PKCE_KEY}).to_string())
    });
    let old = start(&core, OR, "");
    let s = start(&core, OR, "");
    assert_ne!(s["flow"], old["flow"]);
    assert_ne!(s["url"], old["url"]);
    assert_eq!(s["userCode"], "");
    assert_eq!(s["interval"], 0);
    let params = parse_form(s["url"].as_str().unwrap().strip_prefix("https://openrouter.ai/auth?").unwrap().as_bytes());
    assert_eq!(params["code_challenge_method"], "S256");
    assert_eq!(params["key_label"], "Baka");
    assert!(!params.contains_key("callback_url") && !s.to_string().contains("verifier"));
    *challenge.lock().unwrap() = params["code_challenge"].clone();
    assert_eq!(finish(&core, &old, "one-use")["error"], "expired");
    cancel(&core, &old);
    let saved = json!({"ok":true, "baseUrl":OR, "model":"notes-small", "hasKey":true, "auth":"oauth"});
    assert_eq!(finish(&core, &s, " one-use "), saved);
    assert_eq!(finish(&core, &s, "one-use")["error"], "expired");
    let disk = fs::read_to_string(core.data_dir().join("accounts.json")).unwrap();
    assert!(!disk.contains(PKCE_KEY) && !disk.contains("one-use") && !disk.contains(OR));
    assert_eq!(writer(&core, "status", json!({})), saved);
    let mut generate = input("self");
    generate["baseUrl"] = json!(OR);
    assert_eq!(writer(&core, "generate", generate)["ok"], true);
    for other in [URL, HF, "https://openrouter.ai/api/v1/other"] {
        assert_eq!(writer(&core, "save", config(other, ""))["error"], "key_required");
    }
    let mut model = config(OR, "");
    model["model"] = json!("changed");
    assert_eq!(writer(&core, "save", model)["auth"], "oauth");
    assert_eq!(writer(&core, "save", config(OR, TOKEN))["auth"], "key");
}

#[test]
fn pending_authorization_cannot_cross_profiles_or_survive_reconfiguration() {
    let core = configured("student", TOKEN, |_| panic!("unexpected post"));
    for base in [URL, "https://openrouter.ai.example/api/v1", "https://router.huggingface.co/v1/other"] {
        assert_eq!(start(&core, base, "")["error"], "invalid_url");
    }
    for (base, client) in [(OR, "client"), (HF, ""), (HF, "x&scope=profile")] {
        assert_eq!(start(&core, base, client)["error"], "invalid_client");
    }
    let s = start(&core, OR, "");
    assert_eq!(cmd(&core, json!({"cmd":"switchProfile", "pid":OTHER_ID})), true);
    assert_eq!(finish(&core, &s, "code")["error"], "profile_changed");
    assert_eq!(writer(&core, "status", json!({}))["hasKey"], false);
    assert_eq!(cmd(&core, json!({"cmd":"switchProfile", "pid":PROFILE_ID})), true);
    let stale = start(&core, OR, "");
    for pid in [OTHER_ID, PROFILE_ID] {
        assert_eq!(cmd(&core, json!({"cmd":"switchProfile", "pid":pid})), true);
    }
    assert_eq!(finish(&core, &stale, "code")["error"], "profile_changed");
    let cancelled = start(&core, OR, "");
    cancel(&core, &cancelled);
    assert_eq!(finish(&core, &cancelled, "code")["error"], "expired");
    let before_save = start(&core, OR, "");
    assert_eq!(writer(&core, "save", config(URL, TOKEN))["ok"], true);
    assert_eq!(finish(&core, &before_save, "code")["error"], "expired");
    let before_clear = start(&core, OR, "");
    assert_eq!(writer(&core, "clear", json!({}))["ok"], true);
    assert_eq!(finish(&core, &before_clear, "code")["error"], "expired");
    let disabled = start(&core, OR, "");
    set(&core, "mod.privacy", true);
    assert_eq!(finish(&core, &disabled, "code")["error"], "disabled");
    set(&core, "mod.privacy", false);
    assert_eq!(finish(&core, &disabled, "code")["error"], "expired");
}

#[test]
fn in_flight_code_cannot_be_replayed_or_committed_after_cancellation() {
    let start_ref = Arc::new(Mutex::new(Value::Null));
    let core = Arc::new_cyclic(|owner: &Weak<Core>| {
        let owner = owner.clone();
        let start_ref = start_ref.clone();
        configured("student", TOKEN, move |_| {
            let core = owner.upgrade().unwrap();
            let s = start_ref.lock().unwrap().take();
            assert_eq!(finish(&core, &s, "code")["error"], "expired");
            cancel(&core, &s);
            Response::new(200, "application/json", json!({"key":PKCE_KEY}).to_string())
        })
    });
    let s = start(&core, OR, "");
    *start_ref.lock().unwrap() = s.clone();
    assert_eq!(finish(&core, &s, "code")["error"], "expired");
    assert_eq!(writer(&core, "status", json!({}))["baseUrl"], URL);
}

#[test]
fn offline_oauth_never_uses_school_transport_or_retries_a_code() {
    let (server, core, _) = setup("writer-offline");
    login(&core);
    set(&core, "mod.excuseWriter", true);
    let before = server.requests().len();
    assert_eq!(start(&core, HF, "client-id")["error"], "network");
    let s = start(&core, OR, "");
    assert_eq!(finish(&core, &s, "one-use")["error"], "network");
    assert_eq!(finish(&core, &s, "one-use")["error"], "expired");
    assert_eq!(server.requests().len(), before);
}
#[test]
fn failed_exchanges_do_not_forward_secrets_or_overwrite_saved_keys() {
    for (status, error) in [(403,"invalid_code"), (301,"provider"), (500,"provider"), (200,"provider")] {
        let core = configured("student", TOKEN, move |_| {
            Response::new(status, "application/json", json!({"key":"bad\nheader", "detail":TOKEN}).to_string())
        });
        let s = start(&core, OR, "");
        assert_eq!(finish(&core, &s, "code"), json!({"ok":false,"error":error}));
        assert_eq!(finish(&core, &s, "code")["error"], "expired");
        assert_eq!(writer(&core, "status", json!({}))["baseUrl"], URL);
    }
}

#[test]
fn device_start_pins_browser_origin_and_ignores_late_replies() {
    for (url, error) in [
        ("https://huggingface.co.example/activate", "provider"), ("https://huggingface.co@elsewhere.example", "provider"),
        ("https://huggingface.co/activate?secret=device", "provider"), ("https://huggingface.co/activate", "expired"),
    ] {
        let core = Arc::new_cyclic(|owner: &Weak<Core>| {
            let owner = owner.clone();
            configured("student", TOKEN, move |req| {
                assert_eq!(req.url, "https://huggingface.co/oauth/device");
                assert_eq!(req.header_value("Authorization"), None);
                assert_eq!(req.header_value("Cookie"), None);
                let form = parse_form(req.body.as_ref().unwrap());
                assert_eq!(form.len(), 2);
                assert_eq!(form["client_id"], "client-id");
                assert_eq!(form["scope"], "inference-api");
                if error == "expired" {
                    let core = owner.upgrade().unwrap();
                    assert_eq!(start(&core, OR, "")["ok"], true);
                }
                let body = json!({"verification_uri":url, "device_code":"device", "user_code":"ABCD-EFGH", "expires_in":900});
                Response::new(200, "application/json", body.to_string())
            })
        });
        assert_eq!(start(&core, HF, "client-id"), json!({"ok":false,"error":error}));
    }
}
