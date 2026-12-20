pub mod accounts;
pub mod auth;
pub mod cache;
pub mod canon;
pub mod cmd;
pub mod directory;
mod excuse_writer;
pub mod http;
pub mod i18n;
pub mod settings;
pub mod sync;
pub mod widget;

#[cfg(target_os = "android")]
mod jni;

#[cfg(target_os = "ios")]
mod ios;

use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard, RwLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde_json::{Map, Value, json};
use sha2::{Digest, Sha256};

use accounts::{Accounts, Profile, Vault};
use cache::Entry;
use http::{HttpTransport, Request, Response, Transport};

pub struct Core {
    data_dir: PathBuf,
    vault: Vault,
    transport: Box<dyn Transport>,
    accounts: Mutex<Accounts>,
    settings: Mutex<Map<String, Value>>,
    writer_oauth: Mutex<Option<excuse_writer::Pending>>,
}

#[derive(Debug, Clone, Default)]
pub struct CallOpts {
    pub cache: Option<bool>,
    pub form: bool,
}

#[derive(Debug, Clone, Default, PartialEq)]
pub struct CallResult {
    pub ok: bool,
    pub status: u16,
    pub body: String,
    pub ts: i64,
    pub from_cache: bool,
    pub offline: bool,
    pub auth_required: bool,
    pub error: String,
}

impl CallResult {
    pub fn failed(error: impl Into<String>) -> Self {
        CallResult { error: error.into(), ..Default::default() }
    }

    pub fn to_json(&self) -> Value {
        json!({
            "ok": self.ok,
            "status": self.status,
            "body": self.body,
            "ts": self.ts,
            "fromCache": self.from_cache,
            "offline": self.offline,
            "authRequired": self.auth_required,
            "error": self.error,
        })
    }
}

pub(crate) enum Sent {
    Response(Response),
    Unavailable(String),
    AuthRequired(u16),
    ProfileChanged,
}

// only a missing file is a first launch, not a locked or damaged store
fn load_store<T: serde::de::DeserializeOwned + Default>(path: &Path) -> Result<T, String> {
    match std::fs::read(path) {
        Ok(raw) => {
            if raw.iter().find(|c| !c.is_ascii_whitespace()) != Some(&b'{') {
                return Err(format!("invalid store: {}", path.display()));
            }
            serde_json::from_slice(&raw).map_err(|_| format!("cannot decode {}", path.display()))
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(T::default()),
        Err(e) => Err(format!("cannot read {}: {e}", path.display())),
    }
}

impl Core {
    pub fn new(data_dir: impl Into<PathBuf>, key: &[u8], transport: Box<dyn Transport>) -> Result<Core, String> {
        let data_dir = data_dir.into();
        let vault = Vault::new(key)?;
        for sub in ["cache", "sync", "tmp"] {
            std::fs::create_dir_all(data_dir.join(sub))
                .map_err(|e| format!("cannot create {}: {e}", data_dir.join(sub).display()))?;
        }
        let accounts = Accounts::load(&data_dir.join("accounts.json"))?;
        let settings_path = data_dir.join("settings.json");
        let mut settings: Map<String, Value> = load_store(&settings_path)?;
        clean_tmp(&data_dir.join("tmp"), &accounts);
        let mut migrated = false;
        for (key, value) in &mut settings {
            if let Some(pid) = private_owner(key) {
                if value.is_object() || value.is_array() {
                    *value = Value::String(vault.seal(pid, key, &value.to_string()));
                    migrated = true;
                }
            }
        }
        if migrated {
            settings::save(&settings_path, &settings)?;
        }
        let legacy = settings.get("login.oneTime").cloned();
        let core = Core {
            data_dir,
            vault,
            transport,
            accounts: Mutex::new(accounts),
            settings: Mutex::new(settings),
            writer_oauth: Mutex::new(None),
        };
        // A JobService can be the first entry point after upgrading from JS-managed guests.
        if let Some(legacy) = legacy {
            for pid in legacy.as_array().into_iter().flatten().filter_map(Value::as_str) {
                core.remove_profile(pid)?;
            }
            let mut stored = lock(&core.settings);
            stored.remove("login.oneTime");
            settings::save(&core.data_dir.join("settings.json"), &stored)?;
        }
        Ok(core)
    }

    pub fn with_http(data_dir: impl Into<PathBuf>, key: &[u8]) -> Result<Core, String> {
        Core::new(data_dir, key, Box::new(HttpTransport::new()))
    }

    pub fn handle(&self, cmd_json: &str) -> String {
        match catch_unwind(AssertUnwindSafe(|| cmd::dispatch(self, cmd_json))) {
            Ok(out) => out,
            Err(panic) => panic_json(panic),
        }
    }

    pub fn data_dir(&self) -> &Path {
        &self.data_dir
    }

    pub(crate) fn transport(&self) -> &dyn Transport {
        self.transport.as_ref()
    }

    pub(crate) fn vault(&self) -> &Vault {
        &self.vault
    }

    pub(crate) fn accounts(&self) -> MutexGuard<'_, Accounts> {
        lock(&self.accounts)
    }

    pub(crate) fn save_accounts(&self, accounts: &Accounts) -> Result<(), String> {
        accounts.save(&self.data_dir.join("accounts.json"))
    }

    pub(crate) fn clear_guest(&self, acc: &mut Accounts) {
        if let Some(p) = acc.temporary.take() {
            let _ = std::fs::remove_dir_all(self.data_dir.join("tmp").join(p.id));
        }
    }

    fn remove_profile(&self, pid: &str) -> Result<(), String> {
        if !accounts::is_profile_id(pid) {
            return Ok(());
        }
        let mut acc = self.accounts();
        if acc.temporary.as_ref().is_some_and(|p| p.id == pid) {
            self.clear_guest(&mut acc);
            acc.revision += 1;
            return Ok(());
        }
        let mut next = acc.clone();
        if next.remove(pid) {
            next.revision += 1;
            self.save_accounts(&next)?;
            *acc = next;
        }
        cache::remove_profile(&self.data_dir, pid).map_err(|e| e.to_string())?;
        let mut stored = lock(&self.settings);
        let previous = stored.len();
        stored.retain(|key, _| {
            !key.rsplit_once('.').is_some_and(|(prefix, id)| id == pid && profile_key(prefix))
        });
        let mut changed = previous != stored.len();
        for key in PROFILE_MAPS {
            if let Some(Value::Object(map)) = stored.get_mut(*key) {
                changed |= map.remove(pid).is_some();
            }
        }
        if stored.get("personal.pid").and_then(Value::as_str) == Some(pid) {
            stored.remove("personal.pid");
            changed = true;
        }
        if changed {
            settings::save(&self.data_dir.join("settings.json"), &stored)?;
        }
        Ok(())
    }

    /// The closure must only touch disk. Removal holds the same lock through cleanup.
    pub fn with_saved_profile<T>(&self, pid: &str, write: impl FnOnce() -> T) -> Option<T> {
        let acc = self.accounts();
        acc.profiles.iter().any(|p| p.id == pid).then(write)
    }

    pub(crate) fn with_current_profile<T>(&self, profile: &Profile, write: impl FnOnce() -> T) -> Option<T> {
        let acc = self.accounts();
        (!profile.one_time && acc.current(profile)).then(write)
    }

    pub fn profiles(&self) -> Vec<Profile> {
        self.accounts().profiles.clone()
    }

    pub fn profile(&self, pid: &str) -> Option<Profile> {
        self.accounts().get(pid).cloned()
    }

    pub fn active_profile_id(&self) -> Option<String> {
        self.accounts().active_profile().map(|p| p.id.clone())
    }

    pub fn settings(&self) -> Value {
        let mut result = settings::merged(&lock(&self.settings));
        if let Some(guest) = &self.accounts().temporary {
            result["login.oneTime"] = json!([guest.id]);
        }
        result
    }

    pub fn setting(&self, key: &str) -> Value {
        self.settings().get(key).cloned().unwrap_or(Value::Null)
    }

    fn client_settings(&self) -> Value {
        let accounts = self.accounts();
        let stored = lock(&self.settings);
        let mut result = settings::merged(&stored);
        let out = result.as_object_mut().expect("settings object");
        let legacy = out.remove("komens.draft").is_some() | out.remove("komens.conceptQueue").is_some();
        if let Some(active) = accounts.active_profile() {
            if active.one_time {
                out.insert("login.oneTime".into(), json!([active.id]));
                return result;
            }
            if legacy { out.insert("komens.legacyDrafts".into(), json!(true)); }
            for (key, value) in stored.iter() {
                if private_owner(key) != Some(active.id.as_str()) { continue; }
                if let Some(record) = value.as_str().and_then(|v| self.vault.open(&active.id, key, v))
                    .and_then(|text| serde_json::from_str(&text).ok())
                {
                    out.insert(key.clone(), record);
                }
            }
        }
        result
    }

    pub(crate) fn set_setting(&self, key: &str, mut value: Value) -> Result<(), String> {
        settings::validate(key, &value)?;
        let acc = self.accounts();
        if key == "login.oneTime" {
            return Err("login.oneTime is managed by the session".into());
        }
        if acc.temporary.is_some() && key != "appIcon" {
            return Err("one-time settings are in memory only".into());
        }
        if let Some((prefix, pid)) = key.rsplit_once('.') {
            if profile_key(prefix) && accounts::is_profile_id(pid) && !acc.profiles.iter().any(|p| p.id == pid) {
                return Err("no saved profile".into());
            }
        }
        if key == "personal.pid" && value.as_str().is_some_and(|id| !acc.profiles.iter().any(|p| p.id == id)) {
            return Err("no saved profile".into());
        }
        if PROFILE_MAPS.contains(&key) {
            if let Some(map) = value.as_object_mut() {
                map.retain(|pid, _| !accounts::is_profile_id(pid) || acc.profiles.iter().any(|p| &p.id == pid));
            }
        }
        if let Some(pid) = private_owner(key) {
            if !value.is_null() {
                if pid.is_empty() || !(value.is_object() || value.is_array()) {
                    return Err("invalid private record".into());
                }
                value = Value::String(self.vault.seal(pid, key, &value.to_string()));
            }
        }
        let mut stored = lock(&self.settings);
        let previous = if value.is_null() {
            stored.remove(key)
        } else {
            stored.insert(key.to_owned(), value)
        };
        if let Err(error) = settings::save(&self.data_dir.join("settings.json"), &stored) {
            if let Some(old) = previous { stored.insert(key.to_owned(), old); } else { stored.remove(key); }
            return Err(error);
        }
        if matches!(key, "mod.excuseWriter" | "mod.safeMode" | "mod.privacy") {
            drop(stored);
            *lock(&self.writer_oauth) = None;
        }
        Ok(())
    }

    pub fn theme_colors(&self) -> Value {
        std::fs::read(self.data_dir.join("theme.json"))
            .ok()
            .and_then(|b| serde_json::from_slice::<Value>(&b).ok())
            .filter(Value::is_object)
            .unwrap_or_else(|| json!({}))
    }

    pub(crate) fn set_theme_colors(&self, colors: &Value) -> Result<(), String> {
        if !colors.is_object() {
            return Err("colors must be an object".into());
        }
        let bytes = serde_json::to_vec(colors).map_err(|e| e.to_string())?;
        cache::write_atomic(&self.data_dir.join("theme.json"), &bytes).map_err(|e| e.to_string())
    }

    pub fn cache_read(&self, pid: &str, method: &str, path: &str, body: &str) -> Option<Entry> {
        self.with_saved_profile(pid, || cache::read(&self.data_dir, pid, method, path, body))?
    }

    pub fn cache_write(&self, pid: &str, method: &str, path: &str, body: &str, status: u16, text: &str) {
        self.with_saved_profile(pid, || {
            let _ = cache::write(&self.data_dir, pid, method, path, body, status, text, now_ms());
        });
    }

    pub fn sync_dir(&self) -> PathBuf {
        self.data_dir.join("sync")
    }

    fn authed_send(&self, profile: &Profile, mut req: Request, path: &str) -> Sent {
        let mut token = match auth::access_token(self, profile) {
            Ok(t) => t,
            Err(e) => return e.into_sent(),
        };
        let retry = read_only(&req.method, path);
        let mut renew = [auth::Renew::Refresh, auth::Renew::Relogin].into_iter();
        loop {
            {
                let acc = self.accounts();
                if !acc.current(profile) || (!retry && !acc.active_profile().is_some_and(|p| p.session == profile.session)) {
                    return Sent::ProfileChanged;
                }
            }
            req.headers.push(("Authorization".into(), format!("Bearer {token}")));
            let resp = match http::send(self.transport(), &req) {
                Ok(r) => r,
                Err(e) => return Sent::Unavailable(e.to_string()),
            };
            if resp.status != 401 && !(resp.status == 403 && path == canon::CENTRAL_STATUS) {
                return Sent::Response(resp);
            }
            let Some(mode) = renew.next().filter(|_| retry) else {
                profile.session.reject(&token);
                return Sent::AuthRequired(resp.status);
            };
            req.headers.pop();
            token = match auth::renew(self, profile, &token, mode) {
                Ok(t) => t,
                Err(_) => return Sent::AuthRequired(resp.status),
            };
        }
    }

    pub fn request(&self, pid: &str, method: &str, path: &str, body: &str, opts: &CallOpts) -> CallResult {
        let Some(profile) = self.profile(pid) else {
            return CallResult::failed("no such profile");
        };
        self.request_for(&profile, method, path, body, opts)
    }

    fn request_for(&self, profile: &Profile, method: &str, path: &str, body: &str, opts: &CallOpts) -> CallResult {
        let method = method.to_ascii_uppercase();
        if !matches!(method.as_str(), "GET" | "POST" | "PUT" | "DELETE") {
            return CallResult::failed(format!("unsupported method {method}"));
        }
        if http::is_central(path) {
            return self.central_request(profile, &method, path, body, opts);
        }
        let url = match http::api_url(&profile.url, path) {
            Ok(u) => u,
            Err(e) => return CallResult::failed(e),
        };
        let use_cache = read_only(&method, path) && opts.cache.unwrap_or_else(|| canon::cached_by_default(&method, path));
        let req = match with_body(Request::new(&method, &url).header("Accept", "application/json"), &method, body, opts) {
            Ok(r) => r,
            Err(e) => return CallResult::failed(e),
        };
        match self.authed_send(profile, req, path) {
            Sent::Response(resp) => {
                let mut text = resp.text();
                if (200..300).contains(&resp.status) {
                    if method == "GET" && path == canon::USER {
                        self.refresh_profile(profile, &text);
                    }
                    if method == "POST" && path == canon::EMERGENCY_START {
                        text = take_emergency_key(profile, &text);
                    }
                    let ts = now_ms();
                    if use_cache {
                        self.with_current_profile(profile, || {
                            let _ = cache::write(&self.data_dir, &profile.id, &method, path, body, resp.status, &text, ts);
                        });
                    }
                    CallResult { ok: true, status: resp.status, body: text, ts, ..Default::default() }
                } else if resp.status >= 500 {
                    self.offline_result(profile, use_cache, &method, path, body, resp.status, text, format!("server error {}", resp.status))
                } else {
                    CallResult { status: resp.status, body: text, error: format!("http {}", resp.status), ..Default::default() }
                }
            }
            Sent::Unavailable(e) => self.offline_result(profile, use_cache, &method, path, body, 0, String::new(), e),
            Sent::AuthRequired(status) => auth_required_result(status),
            Sent::ProfileChanged => CallResult::failed("profile_changed"),
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn offline_result(
        &self,
        profile: &Profile,
        use_cache: bool,
        method: &str,
        path: &str,
        body: &str,
        status: u16,
        text: String,
        error: String,
    ) -> CallResult {
        if use_cache {
            if let Some(Some(hit)) = self.with_current_profile(profile, || cache::read(&self.data_dir, &profile.id, method, path, body)) {
                return CallResult {
                    ok: true,
                    status: hit.status,
                    body: hit.body,
                    ts: hit.ts,
                    from_cache: true,
                    offline: true,
                    ..Default::default()
                };
            }
        }
        CallResult { status, body: text, offline: true, error, ..Default::default() }
    }

    /// emergency service calls with Status on the bearer token and the rest on EmergencyUserKey only
    fn central_request(&self, profile: &Profile, method: &str, path: &str, body: &str, opts: &CallOpts) -> CallResult {
        let (url, kind) = match http::central_url(method, path) {
            Ok(v) => v,
            Err(e) => return CallResult::failed(e),
        };
        let use_cache = method == "GET" && opts.cache.unwrap_or(false);
        let mut req = match with_body(Request::new(method, &url).header("Accept", "application/json"), method, body, opts) {
            Ok(r) => r,
            Err(e) => return CallResult::failed(e),
        };
        let status_call = kind == http::CentralAuth::Bearer;
        let resp = if status_call {
            match self.authed_send(profile, req, path) {
                Sent::Response(r) => r,
                Sent::ProfileChanged => return CallResult::failed("profile_changed"),
                Sent::AuthRequired(status) => {
                    profile.session.set_emergency_key(None);
                    return auth_required_result(status);
                }
                Sent::Unavailable(e) => {
                    return self.offline_result(profile, use_cache, method, path, body, 0, String::new(), e);
                }
            }
        } else {
            let mut rejected = None;
            loop {
                let key = if let Some(key) = profile.session.emergency_key() {
                    key
                } else {
                    let probe = self.central_request(profile, "GET", canon::CENTRAL_STATUS, "", &CallOpts::default());
                    if !probe.ok && probe.status != 404 {
                        return probe;
                    }
                    let Some(key) = profile.session.emergency_key() else {
                        return rejected.map(auth_required_result).unwrap_or_else(|| CallResult::failed("no active emergency"));
                    };
                    key
                };
                if !self.accounts().active_profile().is_some_and(|p| p.session == profile.session) {
                    return CallResult::failed("profile_changed");
                }
                req.headers.push(("EmergencyUserKey".into(), key));
                let resp = match http::send(self.transport(), &req) {
                    Ok(r) => r,
                    Err(e) => return self.offline_result(profile, use_cache, method, path, body, 0, String::new(), e.to_string()),
                };
                if !matches!(resp.status, 401 | 403) {
                    break resp;
                }
                profile.session.set_emergency_key(None);
                if method != "GET" || rejected.is_some() {
                    return auth_required_result(resp.status);
                }
                rejected = Some(resp.status);
                req.headers.pop();
            }
        };
        let mut text = resp.text();
        if !(200..300).contains(&resp.status) {
            if status_call {
                profile.session.set_emergency_key(None);
            }
            if resp.status >= 500 {
                return self.offline_result(profile, use_cache, method, path, body, resp.status, text, format!("server error {}", resp.status));
            }
            return CallResult { status: resp.status, body: text, error: format!("http {}", resp.status), ..Default::default() };
        }
        if status_call {
            text = take_emergency_key(profile, &text);
        }
        if path == canon::CENTRAL_END {
            profile.session.set_emergency_key(None);
        }
        let ts = now_ms();
        if use_cache {
            self.with_current_profile(profile, || {
                let _ = cache::write(&self.data_dir, &profile.id, method, path, body, resp.status, &text, ts);
            });
        }
        CallResult { ok: true, status: resp.status, body: text, ts, ..Default::default() }
    }

    fn refresh_profile(&self, profile: &Profile, text: &str) {
        let Ok(user) = serde_json::from_str::<Value>(text) else { return };
        let mut acc = self.accounts();
        if acc.current(profile) && acc.get_mut(&profile.id).is_some_and(|p| p.apply_user(&user)) && !profile.one_time {
            let _ = self.save_accounts(&acc);
        }
    }
}

fn read_only(method: &str, path: &str) -> bool {
    method == "GET" || canon::is_read_only_post(method, path.split('?').next().unwrap_or(""))
}

fn take_emergency_key(profile: &Profile, text: &str) -> String {
    let Ok(Value::Object(mut obj)) = serde_json::from_str::<Value>(text) else {
        profile.session.set_emergency_key(None);
        return text.to_string();
    };
    let key = obj.remove("EmergencyUserKey").and_then(|v| v.as_str().filter(|s| !s.is_empty()).map(str::to_owned));
    profile.session.set_emergency_key(key);
    obj.remove("CustomFirebaseJwt");
    Value::Object(obj).to_string()
}

fn auth_required_result(status: u16) -> CallResult {
    CallResult { status, auth_required: true, error: "authRequired".into(), ..Default::default() }
}

fn with_body(req: Request, method: &str, body: &str, opts: &CallOpts) -> Result<Request, String> {
    if method == "GET" {
        return Ok(req);
    }
    if opts.form {
        let form = http::form_from_json(body)?;
        Ok(req.header("Content-Type", "application/x-www-form-urlencoded").body(form.into_bytes()))
    } else {
        Ok(req.header("Content-Type", "application/json").body(body.as_bytes().to_vec()))
    }
}

static GLOBAL: RwLock<Option<Arc<Core>>> = RwLock::new(None);

pub fn init(data_dir: &str, key: &[u8]) -> String {
    let made = catch_unwind(|| Core::with_http(data_dir, key));
    match made {
        Ok(Ok(core)) => {
            *GLOBAL.write().unwrap_or_else(|e| e.into_inner()) = Some(Arc::new(core));
            json!({"ok": true}).to_string()
        }
        Ok(Err(e)) => json!({"ok": false, "error": e}).to_string(),
        Err(panic) => panic_json(panic),
    }
}

pub fn handle(cmd_json: &str) -> String {
    let core = GLOBAL.read().unwrap_or_else(|e| e.into_inner()).clone();
    match core {
        Some(core) => core.handle(cmd_json),
        None => json!({"ok": false, "error": "not initialized"}).to_string(),
    }
}

fn panic_json(panic: Box<dyn std::any::Any + Send>) -> String {
    let msg = panic
        .downcast_ref::<&str>()
        .map(|s| s.to_string())
        .or_else(|| panic.downcast_ref::<String>().cloned())
        .unwrap_or_else(|| "unknown".into());
    json!({"ok": false, "error": format!("panic: {msg}")}).to_string()
}

pub(crate) fn lock<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

pub fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

pub fn sha256_hex(data: &[u8]) -> String {
    Sha256::digest(data).iter().map(|b| format!("{b:02x}")).collect()
}

pub(crate) fn random_bytes<const N: usize>() -> [u8; N] {
    let mut buf = [0u8; N];
    getrandom::fill(&mut buf).expect("system random source unavailable");
    buf
}

pub(crate) fn random_hex(n: usize) -> String {
    let mut buf = vec![0u8; n];
    getrandom::fill(&mut buf).expect("system random source unavailable");
    buf.iter().map(|b| format!("{b:02x}")).collect()
}

fn private_owner(key: &str) -> Option<&str> {
    if matches!(key, "komens.draft" | "komens.conceptQueue") {
        return Some("");
    }
    let (kind, pid) = key.rsplit_once('.')?;
    match kind {
        "komens.draft" | "komens.conceptQueue" | "pluginData.lessonNotes" | "pluginData.gradeLogger"
        | "pluginData.schoolRecords" | "pluginData.teacherStats" | "pluginData.assessmentPlan"
        | "pluginData.homeworkLogger" | "pluginData.teacherAliases" | "pluginData.messageTemplates"
        | "pluginData.gradeSpoilers" | "pluginData.calendarExport"
            if accounts::is_profile_id(pid) => Some(pid),
        _ => None,
    }
}

fn profile_key(prefix: &str) -> bool {
    prefix.starts_with("pluginData.") || PROFILE_KEYS.contains(&prefix)
}

const PROFILE_KEYS: &[&str] = &[
    "komens.draft", "komens.conceptQueue", "komens.asDirector", "emergency.safe",
    "emergency.draft", "emergency.message", "emergency.settings", "emergency.started",
    "marks.seen", "marks.open", "mod.dashboard", "mod.layout", "notify", "avatar",
];
const PROFILE_MAPS: &[&str] = &["accounts.names", "accounts.avatars", "personal", "personal.mods", "homework.toggleDenied"];

fn clean_tmp(dir: &Path, accounts: &Accounts) {
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    let day = Duration::from_secs(24 * 3600);
    for entry in entries.flatten() {
        if entry.file_type().is_ok_and(|t| t.is_dir()) {
            let pid = entry.file_name();
            if accounts.get(&pid.to_string_lossy()).is_some() {
                clean_tmp(&entry.path(), accounts);
            } else if accounts::is_profile_id(&pid.to_string_lossy()) {
                let _ = std::fs::remove_dir_all(entry.path());
            }
            continue;
        }
        let old = entry
            .metadata()
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.elapsed().ok())
            .is_some_and(|age| age > day);
        if old {
            let _ = std::fs::remove_file(entry.path());
        }
    }
}

pub fn local_now() -> String {
    local_datetime(now_ms())
}

pub fn local_datetime(ms: i64) -> String {
    let secs = ms.div_euclid(1000);
    let (y, mo, d, h, mi, s) = local_parts(secs);
    format!("{y:04}-{mo:02}-{d:02}T{h:02}:{mi:02}:{s:02}")
}

#[cfg(unix)]
fn local_parts(secs: i64) -> (i64, u32, u32, u32, u32, u32) {
    use std::ffi::{c_char, c_int, c_long};

    #[repr(C)]
    struct Tm {
        tm_sec: c_int,
        tm_min: c_int,
        tm_hour: c_int,
        tm_mday: c_int,
        tm_mon: c_int,
        tm_year: c_int,
        tm_wday: c_int,
        tm_yday: c_int,
        tm_isdst: c_int,
        tm_gmtoff: c_long,
        tm_zone: *const c_char,
    }

    unsafe extern "C" {
        fn localtime_r(t: *const c_long, out: *mut Tm) -> *mut Tm;
    }

    let t = secs as c_long;
    let mut tm = Tm {
        tm_sec: 0,
        tm_min: 0,
        tm_hour: 0,
        tm_mday: 0,
        tm_mon: 0,
        tm_year: 0,
        tm_wday: 0,
        tm_yday: 0,
        tm_isdst: 0,
        tm_gmtoff: 0,
        tm_zone: std::ptr::null(),
    };
    // both pointers live for the call and tm matches the libc layout
    let res = unsafe { localtime_r(&t, &mut tm) };
    if res.is_null() {
        return utc_parts(secs);
    }
    (
        tm.tm_year as i64 + 1900,
        tm.tm_mon as u32 + 1,
        tm.tm_mday as u32,
        tm.tm_hour as u32,
        tm.tm_min as u32,
        tm.tm_sec as u32,
    )
}

#[cfg(not(unix))]
fn local_parts(secs: i64) -> (i64, u32, u32, u32, u32, u32) {
    utc_parts(secs)
}

fn utc_parts(secs: i64) -> (i64, u32, u32, u32, u32, u32) {
    let days = secs.div_euclid(86400);
    let rem = secs.rem_euclid(86400);
    let (y, m, d) = canon::civil_from_days(days);
    (y, m, d, (rem / 3600) as u32, (rem % 3600 / 60) as u32, (rem % 60) as u32)
}
