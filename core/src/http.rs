use std::collections::HashMap;
use std::fmt;
use std::fs::OpenOptions;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::Duration;

use serde::Deserialize;
use serde_json::{Value, json};
use ureq::config::RedirectAuthHeaders;
use ureq::tls::{RootCerts, TlsConfig, TlsProvider};

use crate::{canon, now_ms, sha256_hex};

pub const CENTRAL_BASE: &str = "https://emergency.service.bakalari.cz";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CentralAuth {
    /// school bearer token and only this call
    Bearer,
    /// EmergencyUserKey header and never the bearer token
    Key,
}

/// method route auth and whether a query is allowed
const CENTRAL_CALLS: &[(&str, &str, CentralAuth, bool)] = &[
    ("GET", "/api/v1/Emergency/Status", CentralAuth::Bearer, false),
    ("GET", "/api/v1/Emergency/ParticipantSelection", CentralAuth::Key, true),
    ("POST", "/api/v1/Emergency/End", CentralAuth::Key, false),
    ("PUT", "/api/v1/Emergency/Expand", CentralAuth::Key, false),
    ("POST", "/api/v1/Emergency/SendNotification", CentralAuth::Key, false),
    ("PUT", "/api/v1/User/SetUserStatus", CentralAuth::Key, false),
    ("PUT", "/api/v1/User/SetNotificationSeen", CentralAuth::Key, false),
];

const MAX_BODY: u64 = 64 * 1024 * 1024;

static OFFLINE: AtomicBool = AtomicBool::new(false);

pub fn set_offline(on: bool) {
    OFFLINE.store(on, Ordering::SeqCst);
}

pub fn is_offline() -> bool {
    OFFLINE.load(Ordering::SeqCst)
}

#[derive(Debug, Clone, PartialEq)]
pub struct Request {
    pub method: String,
    pub url: String,
    pub headers: Vec<(String, String)>,
    pub body: Option<Vec<u8>>,
}

impl Request {
    pub fn new(method: &str, url: &str) -> Self {
        Request { method: method.to_ascii_uppercase(), url: url.to_string(), headers: Vec::new(), body: None }
    }

    pub fn header(mut self, name: &str, value: &str) -> Self {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }

    pub fn body(mut self, body: Vec<u8>) -> Self {
        self.body = Some(body);
        self
    }

    pub fn header_value(&self, name: &str) -> Option<&str> {
        self.headers.iter().find(|(k, _)| k.eq_ignore_ascii_case(name)).map(|(_, v)| v.as_str())
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct Response {
    pub status: u16,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl Response {
    pub fn new(status: u16, content_type: &str, body: impl Into<Vec<u8>>) -> Self {
        Response { status, headers: vec![("Content-Type".into(), content_type.into())], body: body.into() }
    }

    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.iter().find(|(k, _)| k.eq_ignore_ascii_case(name)).map(|(_, v)| v.as_str())
    }

    pub fn text(&self) -> String {
        String::from_utf8_lossy(&self.body).into_owned()
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum NetError {
    Offline,
    Timeout,
    Network(String),
}

impl fmt::Display for NetError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            NetError::Offline => write!(f, "network: offline"),
            NetError::Timeout => write!(f, "network: timeout"),
            NetError::Network(e) => write!(f, "network: {e}"),
        }
    }
}

pub trait Transport: Send + Sync {
    fn execute(&self, req: &Request) -> Result<Response, NetError>;

    // keep credentials and drafts out of fixture write logs
    fn private_post(&self, _req: &Request) -> Result<Response, NetError> {
        Err(NetError::Offline)
    }
}

pub fn send(transport: &dyn Transport, req: &Request) -> Result<Response, NetError> {
    if is_offline() {
        return Err(NetError::Offline);
    }
    transport.execute(req)
}

pub struct HttpTransport {
    agent: ureq::Agent,
}

impl HttpTransport {
    fn tls() -> TlsConfig {
        TlsConfig::builder().provider(TlsProvider::Rustls).root_certs(RootCerts::WebPki).build()
    }

    pub fn new() -> Self {
        let config = ureq::Agent::config_builder()
            .timeout_connect(Some(Duration::from_secs(15)))
            .timeout_recv_response(Some(Duration::from_secs(30)))
            .timeout_recv_body(Some(Duration::from_secs(30)))
            .timeout_send_body(Some(Duration::from_secs(30)))
            .http_status_as_error(false)
            .https_only(true)
            .max_redirects(5)
            .redirect_auth_headers(RedirectAuthHeaders::SameHost)
            .user_agent("Baka")
            .tls_config(Self::tls())
            .build();
        HttpTransport { agent: config.into() }
    }
}

impl Default for HttpTransport {
    fn default() -> Self {
        Self::new()
    }
}

impl Transport for HttpTransport {
    fn execute(&self, req: &Request) -> Result<Response, NetError> {
        let mut builder = ureq::http::Request::builder().method(req.method.as_str()).uri(req.url.as_str());
        for (k, v) in &req.headers {
            builder = builder.header(k.as_str(), v.as_str());
        }
        let result = match &req.body {
            Some(body) => builder.body(body.as_slice()).map(|r| self.agent.run(r)),
            None => builder.body(()).map(|r| self.agent.run(r)),
        };
        let resp = match result {
            Ok(Ok(r)) => r,
            Ok(Err(e)) => return Err(map_error(e)),
            Err(e) => return Err(NetError::Network(format!("bad request: {e}"))),
        };
        let status = resp.status().as_u16();
        let headers = resp
            .headers()
            .iter()
            .map(|(k, v)| (k.as_str().to_string(), String::from_utf8_lossy(v.as_bytes()).into_owned()))
            .collect();
        let body = resp.into_body().with_config().limit(MAX_BODY).read_to_vec().map_err(map_error)?;
        Ok(Response { status, headers, body })
    }

    fn private_post(&self, req: &Request) -> Result<Response, NetError> {
        let agent: ureq::Agent = ureq::Agent::config_builder()
            .tls_config(Self::tls())
            .https_only(true)
            .proxy(None)
            .max_redirects(0)
            .timeout_global(Some(Duration::from_secs(30)))
            .http_status_as_error(false)
            .build().into();
        let mut post = agent.post(req.url.as_str());
        for (name, value) in &req.headers {
            post = post.header(name.as_str(), value.as_str());
        }
        let resp = post.send(req.body.as_deref().unwrap_or_default()).map_err(map_error)?;
        let status = resp.status().as_u16();
        // device authorization reports pending and slow_down in 400 responses.
        let oauth_error = (400..500).contains(&status) && matches!(req.url.as_str(), HF_DEVICE | HF_TOKEN);
        let body = if status == 200 || oauth_error {
            resp.into_body().with_config().limit(PRIVATE_LIMIT).read_to_vec().map_err(map_error)?
        } else {
            Vec::new()
        };
        Ok(Response { status, headers: Vec::new(), body })
    }
}

pub(crate) const PRIVATE_LIMIT: u64 = 128 * 1024;
pub(crate) const HF_DEVICE: &str = "https://huggingface.co/oauth/device";
pub(crate) const HF_TOKEN: &str = "https://huggingface.co/oauth/token";

fn map_error(e: ureq::Error) -> NetError {
    match e {
        ureq::Error::Timeout(_) => NetError::Timeout,
        ureq::Error::Io(io) if io.kind() == std::io::ErrorKind::TimedOut => NetError::Timeout,
        ureq::Error::HostNotFound => NetError::Network("host not found".into()),
        ureq::Error::RequireHttpsOnly(u) => NetError::Network(format!("refused non-https url {u}")),
        other => NetError::Network(other.to_string()),
    }
}

pub fn api_url(base: &str, path: &str) -> Result<String, String> {
    if path.starts_with("central:") {
        return Err(format!("central path not allowed here: {path}"));
    }
    if path != "/api/3" && !path.starts_with("/api/3/") {
        return Err(format!("path must start with /api/3/: {path}"));
    }
    if !base.starts_with("https://") {
        return Err("profile url is not https".into());
    }
    check_path_chars(path)?;
    Ok(format!("{base}{}", encode_unsafe(path)))
}

pub fn is_central(path: &str) -> bool {
    path.starts_with("central:")
}

/// maps an allowlisted central:/api/v1/ call to its url and auth kind
pub fn central_url(method: &str, path: &str) -> Result<(String, CentralAuth), String> {
    let rest = path.strip_prefix("central:").ok_or_else(|| format!("not a central path: {path}"))?;
    check_path_chars(rest)?;
    let (route, query) = match rest.split_once('?') {
        Some((r, q)) => (r, Some(q)),
        None => (rest, None),
    };
    let method = method.to_ascii_uppercase();
    let call = CENTRAL_CALLS.iter().find(|(m, r, _, _)| *m == method && *r == route);
    match call {
        Some((_, _, _, false)) if query.is_some() => Err(format!("central call takes no query: {path}")),
        Some((_, _, auth, _)) => Ok((format!("{CENTRAL_BASE}{}", encode_unsafe(rest)), *auth)),
        None => Err(format!("central call not allowed: {method} {path}")),
    }
}

fn check_path_chars(path: &str) -> Result<(), String> {
    let bad = |why: &str| Err(format!("bad path ({why}): {path}"));
    if path.chars().any(|c| c.is_control() || c == '\\' || c == '#') {
        return bad("character");
    }
    let route = path.split('?').next().unwrap_or("");
    if route.contains("//") {
        return bad("empty segment");
    }
    let bytes = path.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            let ok = bytes.get(i + 1).is_some_and(u8::is_ascii_hexdigit)
                && bytes.get(i + 2).is_some_and(u8::is_ascii_hexdigit);
            if !ok {
                return bad("percent escape");
            }
            i += 3;
        } else {
            i += 1;
        }
    }
    for seg in route.split('/') {
        let decoded = percent_decode(seg);
        if decoded == b"." || decoded == b".." || decoded.contains(&b'/') || decoded.contains(&b'\\') {
            return bad("dot or slash segment");
        }
    }
    Ok(())
}

/// encodes only bytes that are illegal in a url and leaves existing escapes alone
fn encode_unsafe(path: &str) -> String {
    let mut out = String::with_capacity(path.len());
    for b in path.bytes() {
        let keep = b.is_ascii_alphanumeric() || b"-._~!$&'()*+,;=:@/?%".contains(&b);
        if keep {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

pub fn percent_decode(s: &str) -> Vec<u8> {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let (Some(h), Some(l)) = (hex_val(b[i + 1]), hex_val(b[i + 2])) {
                out.push(h * 16 + l);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    out
}

fn hex_val(c: u8) -> Option<u8> {
    (c as char).to_digit(16).map(|d| d as u8)
}

pub fn form_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'*' => out.push(b as char),
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

pub fn form_body(pairs: &[(&str, &str)]) -> String {
    pairs.iter().map(|(k, v)| format!("{}={}", form_encode(k), form_encode(v))).collect::<Vec<_>>().join("&")
}

pub fn form_from_json(body: &str) -> Result<String, String> {
    if body.trim().is_empty() {
        return Ok(String::new());
    }
    let value: Value = serde_json::from_str(body).map_err(|e| format!("form body is not json: {e}"))?;
    let Value::Object(map) = value else {
        return Err("form body must be a json object".into());
    };
    let mut pairs: Vec<(String, String)> = Vec::new();
    for (k, v) in map {
        let items = match v {
            Value::Array(a) => a,
            other => vec![other],
        };
        for item in items {
            let text = match item {
                Value::Null => continue,
                Value::String(s) => s,
                other => other.to_string(),
            };
            pairs.push((k.clone(), text));
        }
    }
    Ok(pairs.iter().map(|(k, v)| format!("{}={}", form_encode(k), form_encode(v))).collect::<Vec<_>>().join("&"))
}

#[derive(Debug, Clone, Deserialize)]
pub struct FixtureEntry {
    #[serde(default = "status_ok")]
    pub status: u16,
    #[serde(default)]
    pub file: Option<String>,
    #[serde(default)]
    pub body: Option<String>,
    #[serde(default, rename = "contentType")]
    pub content_type: Option<String>,
}

fn status_ok() -> u16 {
    200
}

pub struct FixtureTransport {
    dir: PathBuf,
    map: HashMap<String, FixtureEntry>,
    writes_log: Option<PathBuf>,
    log_lock: Mutex<()>,
    counter: AtomicU64,
}

impl FixtureTransport {
    pub fn new(dir: impl Into<PathBuf>, map: HashMap<String, FixtureEntry>, writes_log: Option<PathBuf>) -> Self {
        FixtureTransport { dir: dir.into(), map, writes_log, log_lock: Mutex::new(()), counter: AtomicU64::new(0) }
    }

    pub fn from_map_file(map_path: &Path, writes_log: Option<PathBuf>) -> Result<Self, String> {
        let raw = std::fs::read(map_path).map_err(|e| format!("cannot read {}: {e}", map_path.display()))?;
        let map: HashMap<String, FixtureEntry> =
            serde_json::from_slice(&raw).map_err(|e| format!("bad fixture map {}: {e}", map_path.display()))?;
        let dir = map_path.parent().map(Path::to_path_buf).unwrap_or_default();
        Ok(Self::new(dir, map, writes_log))
    }

    fn serve(&self, entry: &FixtureEntry) -> Result<Response, NetError> {
        let content_type = entry.content_type.clone().unwrap_or_else(|| "application/json; charset=utf-8".into());
        let mut status = entry.status;
        let mut body = match (&entry.file, &entry.body) {
            (Some(file), _) => std::fs::read(self.dir.join(file))
                .map_err(|e| NetError::Network(format!("fixture file {file}: {e}")))?,
            (None, Some(text)) => text.clone().into_bytes(),
            (None, None) => Vec::new(),
        };
        if let Ok(Value::Object(wrapped)) = serde_json::from_slice::<Value>(&body) {
            if let Some(code) = wrapped.get("_status").and_then(Value::as_u64) {
                if code == 0 {
                    return Err(NetError::Network("fixture recorded a network error".into()));
                }
                status = code as u16;
                body = wrapped.get("_body").and_then(Value::as_str).unwrap_or("").as_bytes().to_vec();
            }
        }
        Ok(Response::new(status, &content_type, body))
    }

    fn log_write(&self, req: &Request, path: &str) {
        let Some(log) = &self.writes_log else { return };
        let body = req.body.as_deref().map(String::from_utf8_lossy).unwrap_or_default();
        let body: String = body.chars().take(8000).collect();
        let line = json!({
            "ts": now_ms(),
            "method": req.method,
            "path": path,
            "contentType": req.header_value("Content-Type").unwrap_or(""),
            "body": body,
        });
        let _guard = crate::lock(&self.log_lock);
        if let Some(parent) = log.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        if let Ok(mut f) = OpenOptions::new().create(true).append(true).open(log) {
            let _ = writeln!(f, "{line}");
        }
    }

    fn next(&self) -> u64 {
        self.counter.fetch_add(1, Ordering::SeqCst) + 1
    }
}

impl Transport for FixtureTransport {
    fn execute(&self, req: &Request) -> Result<Response, NetError> {
        let path = fixture_path(&req.url);
        let route = path.split('?').next().unwrap_or("");
        let base_key = format!("{} {}", req.method, path);
        let body = req.body.as_deref().unwrap_or(&[]);
        let write = is_write(&req.method, route);
        if write {
            self.log_write(req, &path);
        }
        let hashed = (!body.is_empty()).then(|| format!("{base_key} {}", sha256_hex(body)));
        let entry = hashed.and_then(|k| self.map.get(&k)).or_else(|| self.map.get(&base_key));
        if let Some(entry) = entry {
            return self.serve(entry);
        }
        if req.method == "POST" && route.ends_with("/api/login") {
            let n = self.next();
            let token = json!({
                "bak:ApiVersion": "3.52.1",
                "access_token": format!("fixture-access-{n}"),
                "refresh_token": format!("fixture-refresh-{n}"),
                "token_type": "Bearer",
                "expires_in": 3600,
                "scope": "offline_access bakalari_api timetable_widget",
            });
            return Ok(Response::new(200, "application/json; charset=utf-8", token.to_string()));
        }
        if write {
            let body = if req.method == "POST" && route.ends_with("/komens/attachment") {
                json!(format!("fixture-attachment-{}", self.next())).to_string()
            } else if req.method == "POST" && route.ends_with("/komens/concept") {
                json!(format!("fixture-concept-{}", self.next())).to_string()
            } else {
                String::new()
            };
            return Ok(Response::new(200, "application/json; charset=utf-8", body));
        }
        Ok(Response::new(404, "application/json; charset=utf-8", r#"{"Message":"fixture missing"}"#))
    }
}

/// strips scheme host and any school sub path so keys look like GET /api/3/marks
fn fixture_path(url: &str) -> String {
    let after_scheme = url.split_once("://").map(|(_, r)| r).unwrap_or(url);
    let path = after_scheme.find('/').map(|i| &after_scheme[i..]).unwrap_or("/");
    let route_end = path.find('?').unwrap_or(path.len());
    let route = &path[..route_end];
    let start = route
        .match_indices("/api")
        .find(|(i, _)| matches!(route.as_bytes().get(i + 4), None | Some(b'/')))
        .map(|(i, _)| i)
        .unwrap_or(0);
    path[start..].to_string()
}

fn is_write(method: &str, route: &str) -> bool {
    method != "GET" && !canon::is_read_only_post(method, route) && !route.ends_with("/api/login")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn api_paths() {
        let b = "https://skola.example";
        assert_eq!(api_url(b, "/api/3").unwrap(), "https://skola.example/api/3");
        assert!(api_url(b, "/api/3/user").is_ok());
        assert!(api_url(b, "/api/30").is_err());
        assert!(api_url(b, "/api/3x").is_err());
        assert!(api_url(b, "central:/api/v1/Emergency/Status").is_err());
        assert!(api_url("http://skola.example", "/api/3").is_err());
    }
}
