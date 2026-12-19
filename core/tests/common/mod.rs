#![allow(dead_code)]

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use baka_core::Core;
use baka_core::http::{NetError, Request, Response, Transport};
use serde_json::{Value, json};

pub const BASE: &str = "https://school.example";
pub const USERNAME: &str = "tester";
pub const PASSWORD: &str = "Tajne-Heslo-123";
pub const KEY: [u8; 32] = [7u8; 32];

pub struct Route {
    pub status: u16,
    pub content_type: String,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

pub struct State {
    pub password: String,
    pub api_version: String,
    pub access: HashSet<String>,
    pub refresh: HashSet<String>,
    pub redeemed: HashSet<String>,
    pub issued: u64,
    pub down: bool,
    pub net_fail: bool,
    pub routes: HashMap<String, Route>,
    pub password_grants: usize,
    pub refresh_grants: usize,
    pub token_delay_ms: u64,
}

/// in-memory stand-in for a bakalari server with single use refresh tokens
pub struct FakeServer {
    state: Mutex<State>,
    log: Mutex<Vec<Request>>,
}

#[derive(Clone)]
pub struct Fake(pub Arc<FakeServer>);

impl Transport for Fake {
    fn execute(&self, req: &Request) -> Result<Response, NetError> {
        self.0.handle(req)
    }
}

pub fn data(name: &str) -> String {
    std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/data").join(name)).unwrap()
}

impl FakeServer {
    pub fn new() -> Arc<FakeServer> {
        let server = Arc::new(FakeServer {
            state: Mutex::new(State {
                password: PASSWORD.into(),
                api_version: "3.52.1".into(),
                access: HashSet::new(),
                refresh: HashSet::new(),
                redeemed: HashSet::new(),
                issued: 0,
                down: false,
                net_fail: false,
                routes: HashMap::new(),
                password_grants: 0,
                refresh_grants: 0,
                token_delay_ms: 0,
            }),
            log: Mutex::new(Vec::new()),
        });
        server.route("GET /api/3/user", 200, &data("user_student.json"));
        server.route("GET /api/3/marks", 200, &data("marks.json"));
        server.route("POST /api/3/komens/messages/received", 200, &data("komens_received.json"));
        server
    }

    pub fn state(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap()
    }

    pub fn route(&self, key: &str, status: u16, body: &str) {
        self.route_full(key, status, "application/json; charset=utf-8", vec![], body.as_bytes().to_vec());
    }

    pub fn route_full(&self, key: &str, status: u16, ct: &str, headers: Vec<(String, String)>, body: Vec<u8>) {
        self.state().routes.insert(key.into(), Route { status, content_type: ct.into(), headers, body });
    }

    pub fn requests(&self) -> Vec<Request> {
        self.log.lock().unwrap().clone()
    }

    pub fn count(&self, method: &str, path: &str) -> usize {
        let url = format!("{BASE}{path}");
        self.requests().iter().filter(|r| r.method == method && r.url == url).count()
    }

    pub fn expire_access(&self) {
        self.state().access.clear();
    }

    pub fn revoke_refresh(&self) {
        let mut st = self.state();
        let all: Vec<String> = st.refresh.drain().collect();
        st.redeemed.extend(all);
    }

    fn handle(&self, req: &Request) -> Result<Response, NetError> {
        self.log.lock().unwrap().push(req.clone());
        let json_resp = |status: u16, v: Value| Ok(Response::new(status, "application/json; charset=utf-8", v.to_string()));
        {
            let st = self.state();
            if st.net_fail {
                return Err(NetError::Network("unreachable".into()));
            }
            if st.down {
                return Ok(Response::new(503, "text/html", "<html>down</html>"));
            }
        }
        if let Some(path) = req.url.strip_prefix(baka_core::http::CENTRAL_BASE).filter(|p| p.starts_with('/')) {
            let st = self.state();
            return match st.routes.get(&format!("CENTRAL {} {}", req.method, path)) {
                Some(r) => Ok(Response::new(r.status, &r.content_type, r.body.clone())),
                None => json_resp(404, json!({"Message": "not found"})),
            };
        }
        let Some(path) = req.url.strip_prefix(BASE).filter(|p| p.starts_with('/')) else {
            return Ok(Response::new(599, "text/plain", "wrong host"));
        };
        match (req.method.as_str(), path) {
            ("GET", "/api/3") => {
                let v = self.state().api_version.clone();
                json_resp(200, json!({"ApiVersion": v, "ApplicationVersion": "1.0", "BaseUrl": "api/3"}))
            }
            ("POST", "/api/login") => {
                let delay = self.state().token_delay_ms;
                if delay > 0 {
                    std::thread::sleep(Duration::from_millis(delay));
                }
                let form = parse_form(req.body.as_deref().unwrap_or(&[]));
                let mut st = self.state();
                if form.get("client_id").map(String::as_str) != Some("ANDR") {
                    return json_resp(400, json!({"error": "invalid_client"}));
                }
                let ok = match form.get("grant_type").map(String::as_str) {
                    Some("password") => {
                        st.password_grants += 1;
                        form.get("username").map(String::as_str) == Some(USERNAME)
                            && form.get("password") == Some(&st.password)
                    }
                    Some("refresh_token") => {
                        st.refresh_grants += 1;
                        let token = form.get("refresh_token").cloned().unwrap_or_default();
                        let valid = st.refresh.remove(&token);
                        st.redeemed.insert(token);
                        valid
                    }
                    _ => return json_resp(400, json!({"error": "invalid_request"})),
                };
                if !ok {
                    return json_resp(
                        400,
                        json!({"error": "invalid_grant", "error_description": "Vložili jste špatné jméno nebo heslo."}),
                    );
                }
                st.issued += 1;
                let (a, r) = (format!("acc-{}", st.issued), format!("ref-{}", st.issued));
                st.access.insert(a.clone());
                st.refresh.insert(r.clone());
                json_resp(
                    200,
                    json!({"bak:ApiVersion": st.api_version, "access_token": a, "refresh_token": r, "token_type": "Bearer", "expires_in": 3600}),
                )
            }
            _ => {
                let st = self.state();
                let bearer = req.header_value("Authorization").and_then(|h| h.strip_prefix("Bearer ")).unwrap_or("");
                if !st.access.contains(bearer) {
                    return json_resp(401, json!({"Message": "Authorization has been denied for this request."}));
                }
                match st.routes.get(&format!("{} {}", req.method, path)) {
                    Some(r) => {
                        let mut resp = Response::new(r.status, &r.content_type, r.body.clone());
                        resp.headers.extend(r.headers.iter().cloned());
                        Ok(resp)
                    }
                    None => json_resp(404, json!({"Message": "No HTTP resource was found"})),
                }
            }
        }
    }
}

pub fn parse_form(body: &[u8]) -> HashMap<String, String> {
    let text = String::from_utf8_lossy(body);
    text.split('&')
        .filter_map(|pair| pair.split_once('='))
        .map(|(k, v)| (decode(k), decode(v)))
        .collect()
}

fn decode(s: &str) -> String {
    let s = s.replace('+', " ");
    String::from_utf8(baka_core::http::percent_decode(&s)).unwrap()
}

static DIRS: AtomicU64 = AtomicU64::new(0);

pub fn temp_dir(name: &str) -> PathBuf {
    let nanos = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos();
    let n = DIRS.fetch_add(1, Ordering::SeqCst);
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join(format!("{name}-{nanos}-{n}"));
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

pub fn core_at(dir: &Path, server: &Arc<FakeServer>) -> Core {
    Core::new(dir, &KEY, Box::new(Fake(server.clone()))).unwrap()
}

pub fn setup(name: &str) -> (Arc<FakeServer>, Core, PathBuf) {
    let server = FakeServer::new();
    let dir = temp_dir(name);
    let core = core_at(&dir, &server);
    (server, core, dir)
}

pub fn cmd(core: &Core, v: Value) -> Value {
    let out = core.handle(&v.to_string());
    if out.is_empty() { Value::Null } else { serde_json::from_str(&out).unwrap_or_else(|_| panic!("not json: {out}")) }
}

pub fn login(core: &Core) -> Value {
    let res = cmd(core, json!({"cmd": "login", "url": BASE, "username": USERNAME, "password": PASSWORD}));
    assert_eq!(res["ok"], true, "login failed: {res}");
    res
}

pub fn get(core: &Core, path: &str) -> Value {
    cmd(core, json!({"cmd": "call", "method": "GET", "path": path, "body": "", "opts": "{}"}))
}
