use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use baka_core::http::{self, FixtureTransport, HttpTransport, NetError, Request, Response, Transport};
use baka_core::{Core, canon};
use serde_json::{Map, Value, json};
use tiny_http::{Header, Method, Server};

use crate::{fixtures_root, index, load_key, repo_root};

const FIXTURE_URL: &str = "https://fixtures.baka.invalid";
const MAX_BRIDGE_BODY: u64 = 16 * 1024 * 1024;
const WORKERS: usize = 8;

pub struct Config {
    pub fixtures: Option<PathBuf>,
    pub role: Option<String>,
    pub port: u16,
    pub data: PathBuf,
    pub assets: PathBuf,
}

struct State {
    core: Core,
    assets: PathBuf,
    root: PathBuf,
}

pub fn run(cfg: Config) -> Result<(), String> {
    let key = load_key(&cfg.data)?;
    let today = &baka_core::local_now()[..10];
    let root = repo_root();
    let transport: Box<dyn Transport> = match &cfg.fixtures {
        Some(dir) => {
            let base = cfg.role.as_ref().map(|_| dir.parent().and_then(Path::parent).map(Path::to_path_buf).unwrap_or_else(fixtures_root));
            let (map, report) = index::build_one(dir, today, base.as_deref(), cfg.role.as_deref() == Some("controller"))?;
            report.print(&map);
            let log = std::env::var_os("BAKA_FIXTURE_LOG").map(PathBuf::from).unwrap_or_else(|| root.join("dev/writes.log"));
            Box::new(FixtureTransport::from_map_file(&map, Some(log))?)
        }
        None => {
            let allow = std::env::var("BAKA_ALLOW_WRITE").is_ok_and(|v| v == "1");
            Box::new(LiveTransport { inner: HttpTransport::new(), allow_write: allow })
        }
    };
    let core = Core::new(&cfg.data, &key, transport)?;
    let mode = match (&cfg.role, &cfg.fixtures) {
        (Some(r), _) => format!("role {r}"),
        (None, Some(d)) => format!("fixtures {}", d.display()),
        (None, None) => "live".to_string(),
    };
    if cfg.fixtures.is_some() {
        auto_login(&core);
    } else if core.active_profile_id().is_none() {
        eprintln!("no stored profile: run `baka-dev login` or log in through the UI");
    }

    let server = Server::http(("127.0.0.1", cfg.port)).map_err(|e| format!("cannot listen on 127.0.0.1:{}: {e}", cfg.port))?;
    let port = server.server_addr().to_ip().map(|a| a.port()).unwrap_or(cfg.port);
    eprintln!("baka-dev {mode}: http://127.0.0.1:{port}/ (data {}, assets {})", cfg.data.display(), cfg.assets.display());

    let server = Arc::new(server);
    let state = Arc::new(State { core, assets: cfg.assets, root });
    let workers: Vec<_> = (0..WORKERS)
        .map(|_| {
            let server = Arc::clone(&server);
            let state = Arc::clone(&state);
            std::thread::spawn(move || {
                while let Ok(req) = server.recv() {
                    handle(&state, req);
                }
            })
        })
        .collect();
    for w in workers {
        let _ = w.join();
    }
    Ok(())
}

/// fixture user json becomes a real profile so the ui starts logged in
fn auto_login(core: &Core) {
    let cmd = json!({"cmd": "login", "url": FIXTURE_URL, "username": "fixture", "password": "fixture"});
    let out: Value = serde_json::from_str(&core.handle(&cmd.to_string())).unwrap_or(Value::Null);
    if out["ok"].as_bool() == Some(true) {
        eprintln!(
            "fixture profile {} ({}) is active",
            out["profile"]["id"].as_str().unwrap_or("?"),
            out["profile"]["userType"].as_str().unwrap_or("?")
        );
    } else {
        eprintln!(
            "fixture login failed ({} {}): the ui will show the login screen",
            out["error"].as_str().unwrap_or("?"),
            out["message"].as_str().unwrap_or("")
        );
    }
}

struct LiveTransport {
    inner: HttpTransport,
    allow_write: bool,
}

impl Transport for LiveTransport {
    fn execute(&self, req: &Request) -> Result<Response, NetError> {
        if !self.allow_write && is_write(req) {
            eprintln!("refused live write {} {}", req.method, api_route(&req.url).unwrap_or("?"));
            let body = json!({"Message": "baka-dev: zápisy jsou v živém režimu vypnuté (spusťte s BAKA_ALLOW_WRITE=1)"});
            return Ok(Response::new(403, "application/json; charset=utf-8", body.to_string()));
        }
        self.inner.execute(req)
    }
}

fn api_route(url: &str) -> Option<&str> {
    let route = url.split('?').next().unwrap_or(url);
    let after = route.split_once("://").map(|(_, r)| r).unwrap_or(route);
    let path = &after[after.find('/')?..];
    let start = path
        .match_indices("/api")
        .find(|(i, _)| matches!(path.as_bytes().get(i + 4), None | Some(b'/')))
        .map(|(i, _)| i)?;
    Some(&path[start..])
}

fn is_write(req: &Request) -> bool {
    if req.method == "GET" {
        return false;
    }
    match api_route(&req.url) {
        Some(route) => route != "/api/login" && !canon::is_read_only_post(&req.method, route),
        None => true,
    }
}

fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name.as_bytes(), value.as_bytes()).expect("static header is valid")
}

fn reply(req: tiny_http::Request, status: u16, content_type: &str, body: Vec<u8>) {
    let resp = tiny_http::Response::from_data(body)
        .with_status_code(status)
        .with_header(header("Content-Type", content_type))
        .with_header(header("Cache-Control", "no-store, no-cache, must-revalidate"))
        .with_header(header("X-Content-Type-Options", "nosniff"));
    let _ = req.respond(resp);
}

fn handle(state: &State, mut req: tiny_http::Request) {
    let url = req.url().to_string();
    let path = url.split('?').next().unwrap_or("").to_string();
    match (req.method().clone(), path.strip_prefix("/bridge/")) {
        (Method::Post, Some(name)) => {
            let name = name.to_string();
            let mut raw = String::new();
            if let Err(e) = req.as_reader().take(MAX_BRIDGE_BODY).read_to_string(&mut raw) {
                return reply(req, 400, "text/plain; charset=utf-8", format!("cannot read body: {e}").into_bytes());
            }
            let args: Vec<Value> = if raw.trim().is_empty() {
                Vec::new()
            } else {
                match serde_json::from_str(&raw) {
                    Ok(Value::Array(a)) => a,
                    _ => return reply(req, 400, "text/plain; charset=utf-8", b"body must be a json array".to_vec()),
                }
            };
            match bridge(state, &name, &args) {
                Some(out) => reply(req, 200, "application/json; charset=utf-8", out.into_bytes()),
                None => reply(req, 400, "text/plain; charset=utf-8", format!("unknown bridge method {name}").into_bytes()),
            }
        }
        (_, Some(_)) => reply(req, 405, "text/plain; charset=utf-8", b"bridge methods are POST".to_vec()),
        (Method::Get | Method::Head, None) => serve_static(state, req, &path),
        _ => reply(req, 405, "text/plain; charset=utf-8", b"method not allowed".to_vec()),
    }
}

fn serve_static(state: &State, req: tiny_http::Request, path: &str) {
    let decoded = String::from_utf8_lossy(&http::percent_decode(path)).into_owned();
    let rel = if decoded == "/" { "index.html" } else { decoded.trim_start_matches('/') };
    let bad = rel.is_empty()
        || rel.contains('\\')
        || rel.contains('\0')
        || rel.split('/').any(|s| s.is_empty() || s == "." || s == "..");
    if bad {
        return reply(req, 404, "text/plain; charset=utf-8", b"not found".to_vec());
    }
    let file = state.assets.join(rel);
    let inside = match (file.canonicalize(), state.assets.canonicalize()) {
        (Ok(f), Ok(a)) => f.starts_with(a) && f.is_file(),
        _ => false,
    };
    if !inside {
        return reply(req, 404, "text/plain; charset=utf-8", b"not found".to_vec());
    }
    match fs::read(&file) {
        Ok(bytes) => reply(req, 200, mime(rel), bytes),
        Err(e) => reply(req, 500, "text/plain; charset=utf-8", format!("cannot read file: {e}").into_bytes()),
    }
}

fn mime(name: &str) -> &'static str {
    let ext = name.rsplit_once('.').map(|(_, e)| e.to_ascii_lowercase()).unwrap_or_default();
    match ext.as_str() {
        "html" | "htm" => "text/html; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" | "map" => "application/json; charset=utf-8",
        "txt" | "md" => "text/plain; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "ico" => "image/x-icon",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        _ => "application/octet-stream",
    }
}

/// js passes every argument as a string but anything else is accepted as its json text
fn arg(args: &[Value], i: usize) -> String {
    match args.get(i) {
        None | Some(Value::Null) => String::new(),
        Some(Value::String(s)) => s.clone(),
        Some(other) => other.to_string(),
    }
}

/// same as obj in Bridge.java
fn obj(s: &str) -> Value {
    match serde_json::from_str::<Value>(s) {
        Ok(v @ Value::Object(_)) => v,
        _ => Value::Object(Map::new()),
    }
}

fn parse(s: &str) -> Value {
    serde_json::from_str(s).unwrap_or(Value::Null)
}

fn truthy(out: &str) -> bool {
    let t = out.trim();
    t == "true" || parse(t)["ok"].as_bool() == Some(true)
}

fn exec(state: &State, cmd: Value) -> String {
    state.core.handle(&cmd.to_string())
}

/// mirrors Bridge.java so the ui sees the same strings as on the phone
fn bridge(state: &State, name: &str, args: &[Value]) -> Option<String> {
    let a = |i| arg(args, i);
    let pid = |i: usize| args.get(i).filter(|v| v.as_str() != Some(""));
    let out = match name {
        "call" => {
            let method = a(0).to_ascii_uppercase();
            let out = exec(state, json!({"cmd": "call", "method": method, "path": a(1), "body": a(2), "opts": obj(&a(3))}));
            let r = parse(&out);
            let flags = ["fromCache", "offline", "authRequired"]
                .iter()
                .filter(|f| r[**f].as_bool() == Some(true))
                .copied()
                .collect::<Vec<_>>()
                .join(",");
            eprintln!("call {method} {} -> {} {} {flags}", a(1), r["ok"], r["status"]);
            out
        }
        "publicGet" => {
            let out = exec(state, json!({"cmd": "publicGet", "url": a(0)}));
            eprintln!("publicGet {} -> {}", a(0), parse(&out)["status"]);
            out
        }
        "login" => {
            let out = exec(state, json!({
                "cmd": "login", "url": a(0), "username": a(1), "password": a(2),
                "schoolName": a(3), "oneTime": a(4) == "true"
            }));
            let r = parse(&out);
            eprintln!("login {} -> {} {}", a(0), r["ok"], r["error"].as_str().unwrap_or(""));
            out
        }
        "download" => download(state, &a(0), &a(1), a(2) == "true", pid(3)),
        "pickAndUpload" => pick_and_upload(state, &a(0), &a(1), pid(2)),
        "pickImage" => {
            eprintln!("pickImage -> sample");
            json!({"ok": true, "cancelled": false, "dataUrl": sample_image()}).to_string()
        }
        "syncNow" => {
            let r = parse(&exec(state, json!({"cmd": "sync", "manual": true})));
            let notifications = r["notifications"].as_array().cloned().unwrap_or_default();
            eprintln!("syncNow -> {} notifications", notifications.len());
            json!({
                "ok": r["ok"].as_bool().unwrap_or(false),
                "notified": notifications.len(),
                "error": r["error"].as_str().unwrap_or(""),
                "notifications": notifications,
                "widgetChanged": r["widgetChanged"].as_bool().unwrap_or(false),
            })
            .to_string()
        }
        "peek" => {
            let out = exec(state, json!({"cmd": "peek", "method": a(0).to_ascii_uppercase(), "path": a(1), "body": a(2), "pid": pid(3)}));
            let r = parse(&out);
            if r.get("body").is_some_and(|b| !b.is_null()) { out } else { String::new() }
        }
        "profiles" => {
            let out = exec(state, json!({"cmd": "profiles"}));
            if out.trim_start().starts_with('[') { out } else { "[]".into() }
        }
        "activeProfile" => {
            let out = exec(state, json!({"cmd": "activeProfile"}));
            if parse(&out).get("id").is_some() { out } else { String::new() }
        }
        "switchProfile" => truthy(&exec(state, json!({"cmd": "switchProfile", "pid": a(0)}))).to_string(),
        "removeProfile" => exec(state, json!({"cmd": "removeProfile", "pid": a(0)})),
        "exit" => exec(state, json!({"cmd": "endOneTime"})),
        "settings" => {
            let out = exec(state, json!({"cmd": "settings"}));
            let r = parse(&out);
            if r.is_object() && r.get("ok").is_none_or(|ok| ok.as_bool() != Some(false)) { out } else { "{}".into() }
        }
        "setSetting" => {
            let raw = args.get(1).cloned().unwrap_or(Value::Null);
            let value = match raw {
                Value::String(s) => serde_json::from_str(&s).unwrap_or(Value::String(s)),
                other => other,
            };
            exec(state, json!({"cmd": "setSetting", "key": a(0), "value": value}))
        }
        "setThemeColors" => exec(state, json!({"cmd": "setThemeColors", "colors": obj(&a(0))})),
        "_offline" => {
            let next = match a(0).as_str() {
                "true" => true,
                "false" => false,
                _ => !http::is_offline(),
            };
            http::set_offline(next);
            eprintln!("offline simulation {}", if next { "on" } else { "off" });
            json!({"offline": next}).to_string()
        }
        "insets" => json!({"top": 0, "bottom": 0, "left": 0, "right": 0}).to_string(),
        "launchRoute" => String::new(),
        "appInfo" => {
            let code = fs::read_to_string(state.root.join("VERSION")).map(|s| s.trim().to_string()).unwrap_or_default();
            json!({"versionName": format!("dev-{code}"), "versionCode": code, "sdk": "36", "device": "baka-dev"}).to_string()
        }
        "notificationsAllowed" => "true".into(),
        "batteryOptimized" => "false".into(),
        "openExternal" | "openWeb" | "openUri" | "share" | "shareUri" | "requestNotificationPermission"
        | "openBatterySettings" | "haptic" => {
            let shown: Vec<String> = args.iter().map(|v| v.as_str().map(str::to_string).unwrap_or_else(|| v.to_string())).collect();
            eprintln!("{name}({})", shown.join(", "));
            String::new()
        }
        _ => return None,
    };
    Some(out)
}

fn download(state: &State, path: &str, filename: &str, open: bool, pid: Option<&Value>) -> String {
    let r = parse(&exec(state, json!({"cmd": "download", "path": path, "filename": filename, "pid": pid})));
    if r["ok"].as_bool() != Some(true) {
        eprintln!("download {path} -> failed {}", r["error"]);
        return json!({
            "ok": false,
            "error": r["error"].as_str().unwrap_or("download failed"),
            "authRequired": r["authRequired"].as_bool().unwrap_or(false),
            "offline": r["offline"].as_bool().unwrap_or(false),
        })
        .to_string();
    }
    let tmp = PathBuf::from(r["file"].as_str().unwrap_or(""));
    let name = r["name"].as_str().unwrap_or("soubor").to_string();
    let dir = state.root.join("dev").join("downloads");
    let saved = fs::create_dir_all(&dir).map_err(|e| e.to_string()).and_then(|_| {
        let target = free_name(&dir, &name);
        fs::copy(&tmp, &target).map(|_| target).map_err(|e| e.to_string())
    });
    let _ = fs::remove_file(&tmp);
    let target = match saved {
        Ok(t) => t,
        Err(e) => return json!({"ok": false, "error": format!("save: {e}")}).to_string(),
    };
    eprintln!("download {path} -> {}{}", target.display(), if open { " (open requested)" } else { "" });
    json!({
        "ok": true,
        "uri": format!("file://{}", target.display()),
        "name": target.file_name().and_then(|n| n.to_str()).unwrap_or(&name),
        "mime": r["mime"],
        "size": r["size"],
        "offline": r["offline"],
        "error": "",
    })
    .to_string()
}

fn free_name(dir: &Path, name: &str) -> PathBuf {
    let first = dir.join(name);
    if !first.exists() {
        return first;
    }
    let (stem, ext) = match name.rfind('.') {
        Some(i) if i > 0 => (&name[..i], &name[i..]),
        _ => (name, ""),
    };
    (1..)
        .map(|n| dir.join(format!("{stem} ({n}){ext}")))
        .find(|p| !p.exists())
        .expect("some numbered name is free")
}

fn pick_and_upload(state: &State, path: &str, accept: &str, pid: Option<&Value>) -> String {
    let sample = state.root.join("dev").join("upload-sample.txt");
    if !sample.exists() {
        if let Err(e) = fs::write(&sample, "Baka dev upload sample\n") {
            return json!({"ok": false, "cancelled": false, "error": format!("cannot create {}: {e}", sample.display())}).to_string();
        }
    }
    let size = fs::metadata(&sample).map(|m| m.len()).unwrap_or(0);
    let cmd = json!({"cmd": "upload", "path": path, "pid": pid, "file": sample.to_string_lossy(), "name": "upload-sample.txt", "mime": "text/plain"});
    let mut r = parse(&exec(state, cmd));
    if !r.is_object() {
        r = json!({"ok": false, "error": "bad core answer"});
    }
    r["name"] = json!("upload-sample.txt");
    r["size"] = json!(size);
    r["mime"] = json!("text/plain");
    r["cancelled"] = json!(false);
    eprintln!("pickAndUpload {path} (accept {accept}) -> {} {}", r["ok"], r["status"]);
    r.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn req(method: &str, url: &str) -> Request {
        Request::new(method, url)
    }

    #[test]
    fn live_write_guard() {
        assert!(!is_write(&req("GET", "https://s.example/bakaweb/api/3/marks")));
        assert!(!is_write(&req("POST", "https://s.example/api/login")));
        assert!(!is_write(&req("POST", "https://s.example/x/api/3/komens/messages/received")));
        assert!(!is_write(&req("POST", "https://s.example/api/3/marks/what-if")));
        assert!(is_write(&req("POST", "https://s.example/api/3/komens/message")));
        assert!(is_write(&req("PUT", "https://s.example/api/3/komens/messages/received/1/mark-as-read")));
        assert!(is_write(&req("DELETE", "https://s.example/api/3/komens/attachment/x")));
        assert!(is_write(&req("POST", "https://s.example/elsewhere")));
    }

    #[test]
    fn bridge_args() {
        assert_eq!(arg(&[json!("a"), json!(2), Value::Null], 1), "2");
        assert_eq!(arg(&[json!("a")], 3), "");
        assert_eq!(obj("[1]"), json!({}));
        assert_eq!(obj("{\"cache\":false}"), json!({"cache": false}));
        assert!(truthy("true") && truthy("{\"ok\":true}") && !truthy("false") && !truthy(""));
        assert_eq!(mime("js/core.js"), "text/javascript; charset=utf-8");
        assert_eq!(mime("fonts/a.woff2"), "font/woff2");
    }
}

fn sample_image() -> String {
    use base64::Engine;
    let svg = "<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256' viewBox='0 0 256 256'>\
<defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f6a96b'/><stop offset='1' stop-color='#d9577a'/></linearGradient></defs>\
<rect width='256' height='256' fill='url(#s)'/><circle cx='176' cy='92' r='30' fill='#fff3c4'/>\
<path d='M0 196 L70 128 L120 170 L168 132 L256 200 L256 256 L0 256 Z' fill='#3b2f4a'/></svg>";
    format!("data:image/svg+xml;base64,{}", base64::engine::general_purpose::STANDARD.encode(svg))
}
