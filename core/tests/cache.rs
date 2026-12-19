mod common;

use baka_core::cache;
use baka_core::sha256_hex;
use common::*;
use serde_json::json;

#[test]
fn cache_key_is_stable_and_specific() {
    assert_eq!(cache::key_string("get", "/api/3/marks", ""), "GET /api/3/marks\n");
    assert_eq!(cache::key("GET", "/api/3/marks", ""), sha256_hex(b"GET /api/3/marks\n"));
    assert_eq!(cache::key("GET", "/api/3/marks", ""), cache::key("get", "/api/3/marks", ""));
    assert_ne!(cache::key("GET", "/api/3/marks", ""), cache::key("POST", "/api/3/marks", ""));
    assert_ne!(cache::key("POST", "/api/3/x", ""), cache::key("POST", "/api/3/x", "{}"));
    assert_ne!(cache::key("GET", "/api/3/subjects/themes/%208", ""), cache::key("GET", "/api/3/subjects/themes/8", ""));
    assert_eq!(cache::key("GET", "/api/3/marks", "").len(), 64);
}

#[test]
fn cache_layout() {
    let (server, core, dir) = setup("cache-layout");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    get(&core, "/api/3/marks");
    let file = dir.join("cache").join(&pid).join(format!("{}.json", sha256_hex(b"GET /api/3/marks\n")));
    assert!(file.exists(), "missing {}", file.display());

    let peek = cmd(&core, json!({"cmd": "peek", "method": "GET", "path": "/api/3/marks", "body": ""}));
    assert!(peek["ts"].as_i64().unwrap() > 0);
    assert!(peek["body"].as_str().unwrap().contains("Testování"));
    assert_eq!(cmd(&core, json!({"cmd": "peek", "method": "GET", "path": "/api/3/nothing", "body": ""})), serde_json::Value::Null);

    cmd(&core, json!({"cmd": "call", "method": "POST", "path": "/api/3/komens/messages/received", "body": "", "opts": ""}));
    let komens = cmd(&core, json!({"cmd": "peek", "method": "POST", "path": "/api/3/komens/messages/received", "body": ""}));
    assert!(komens["body"].as_str().unwrap().contains("tělocvik"));

    server.route("POST /api/3/marks/what-if", 200, "{\"AverageText\":\"1,00 \"}");
    cmd(&core, json!({"cmd": "call", "method": "POST", "path": "/api/3/marks/what-if", "body": "{\"a\":1}", "opts": ""}));
    assert_eq!(cmd(&core, json!({"cmd": "peek", "method": "POST", "path": "/api/3/marks/what-if", "body": "{\"a\":1}"})), serde_json::Value::Null);

    server.route("PUT /api/3/komens/message/1/mark-as-read", 200, "");
    let put = cmd(&core, json!({"cmd": "call", "method": "PUT", "path": "/api/3/komens/message/1/mark-as-read", "body": "", "opts": ""}));
    assert_eq!(put["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd": "peek", "method": "PUT", "path": "/api/3/komens/message/1/mark-as-read", "body": ""})), serde_json::Value::Null);

    let entries = std::fs::read_dir(dir.join("cache").join(&pid)).unwrap().count();
    assert_eq!(entries, 3, "user, marks and komens received");
}

#[test]
fn removing_and_readding_a_profile_invalidates_inflight_cache_and_refresh_writes() {
    use baka_core::http::{NetError, Request, Response, Transport};
    use std::sync::mpsc::{Sender, channel};
    use std::time::Duration;

    struct Paused(Fake, Sender<Sender<()>>);
    impl Transport for Paused {
        fn execute(&self, req: &Request) -> Result<Response, NetError> {
            let response = self.0.execute(req)?;
            if response.status == 200 && (req.url.ends_with("/marks")
                || (req.url.ends_with("/api/login") && parse_form(req.body.as_ref().unwrap())["grant_type"] == "refresh_token"))
            {
                let (resume, wait) = channel();
                self.1.send(resume).unwrap();
                wait.recv_timeout(Duration::from_secs(5)).unwrap();
            }
            Ok(response)
        }
    }

    let (paused, ready) = channel();
    let server = FakeServer::new();
    let dir = temp_dir("late-responses");
    let core = baka_core::Core::new(&dir, &KEY, Box::new(Paused(Fake(server.clone()), paused))).unwrap();
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    for refresh in [false, true] {
        if refresh {
            server.expire_access();
        }
        std::thread::scope(|s| {
            let worker = s.spawn(|| get(&core, "/api/3/marks"));
            let resume = ready.recv_timeout(Duration::from_secs(5)).unwrap();
            assert_eq!(cmd(&core, json!({"cmd":"removeProfile","pid":pid})), true);
            assert!(core.with_saved_profile(&pid, || ()).is_none());
            assert_eq!(login(&core)["profile"]["id"], pid);
            let fresh = std::fs::read(dir.join("accounts.json")).unwrap();
            resume.send(()).unwrap();
            worker.join().unwrap();
            assert_eq!(std::fs::read(dir.join("accounts.json")).unwrap(), fresh);
            assert!(core.cache_read(&pid, "GET", "/api/3/marks", "").is_none());
        });
    }
}

#[test]
fn errors_do_not_overwrite_the_cache() {
    let (server, core, _dir) = setup("cache-errors");
    login(&core);
    let ok = get(&core, "/api/3/marks");
    server.route("GET /api/3/marks", 403, "{\"Message\":\"An error has occurred.\"}");
    let denied = get(&core, "/api/3/marks");
    assert_eq!(denied["ok"], false);
    assert_eq!(denied["status"], 403);
    assert_eq!(denied["error"], "http 403");
    let peek = cmd(&core, json!({"cmd": "peek", "method": "GET", "path": "/api/3/marks", "body": ""}));
    assert_eq!(peek["body"], ok["body"]);
}
