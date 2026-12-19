mod common;

use baka_core::Core;
use baka_core::http::{FixtureTransport, Request, Transport};
use baka_core::sha256_hex;
use common::temp_dir;
use serde_json::json;

fn transport() -> (FixtureTransport, std::path::PathBuf) {
    let dir = temp_dir("fixture");
    std::fs::write(dir.join("marks.json"), r#"{"Subjects":[]}"#).unwrap();
    std::fs::write(dir.join("denied.json"), r#"{"_status":403,"_body":"{\"Message\":\"An error has occurred.\"}"}"#).unwrap();
    std::fs::write(dir.join("whatif_a.json"), r#"{"AverageText":"1,50 "}"#).unwrap();
    std::fs::write(dir.join("user.json"), common::data("user_student.json")).unwrap();
    std::fs::write(dir.join("api3.json"), r#"{"ApiVersion":"3.52.1"}"#).unwrap();
    let body_hash = sha256_hex(br#"{"a":1}"#);
    let map = json!({
        "GET /api/3": {"status": 200, "file": "api3.json"},
        "GET /api/3/user": {"status": 200, "file": "user.json"},
        "GET /api/3/marks": {"status": 200, "file": "marks.json", "contentType": "application/json"},
        "GET /api/3/marks/measures": {"status": 403, "file": "denied.json"},
        format!("POST /api/3/marks/what-if {body_hash}"): {"status": 200, "file": "whatif_a.json"},
    });
    std::fs::write(dir.join("map.json"), map.to_string()).unwrap();
    let log = dir.join("writes.log");
    (FixtureTransport::from_map_file(&dir.join("map.json"), Some(log)).unwrap(), dir)
}

#[test]
fn fixture_map_lookup() {
    let (t, dir) = transport();
    let marks = t.execute(&Request::new("GET", "https://any.example/api/3/marks")).unwrap();
    assert_eq!(marks.status, 200);
    assert_eq!(marks.text(), r#"{"Subjects":[]}"#);
    assert_eq!(marks.header("content-type"), Some("application/json"));

    let sub = t.execute(&Request::new("GET", "https://any.example/bakaweb/api/3/marks")).unwrap();
    assert_eq!(sub.status, 200);

    let denied = t.execute(&Request::new("GET", "https://x.example/api/3/marks/measures")).unwrap();
    assert_eq!(denied.status, 403);
    assert_eq!(denied.text(), r#"{"Message":"An error has occurred."}"#);

    let whatif = t.execute(&Request::new("POST", "https://x.example/api/3/marks/what-if").body(br#"{"a":1}"#.to_vec())).unwrap();
    assert!(whatif.text().contains("1,50"));
    let other = t.execute(&Request::new("POST", "https://x.example/api/3/marks/what-if").body(br#"{"a":2}"#.to_vec())).unwrap();
    assert_eq!(other.status, 404);
    assert_eq!(other.text(), r#"{"Message":"fixture missing"}"#);

    let write = t.execute(&Request::new("PUT", "https://x.example/api/3/komens/message/1/mark-as-read").body(vec![])).unwrap();
    assert_eq!(write.status, 200);
    let upload = t.execute(&Request::new("POST", "https://x.example/api/3/komens/attachment").body(b"--b".to_vec())).unwrap();
    assert!(serde_json::from_slice::<String>(&upload.body).unwrap().starts_with("fixture-attachment-"));
    let log = std::fs::read_to_string(dir.join("writes.log")).unwrap();
    let lines: Vec<serde_json::Value> = log.lines().map(|l| serde_json::from_str(l).unwrap()).collect();
    assert_eq!(lines.len(), 2, "only writes are logged, not what-if or gets");
    assert_eq!(lines[0]["method"], "PUT");
    assert_eq!(lines[0]["path"], "/api/3/komens/message/1/mark-as-read");
    assert_eq!(lines[1]["path"], "/api/3/komens/attachment");
}

#[test]
fn core_runs_on_fixtures() {
    let (t, dir) = transport();
    let core = Core::new(dir.join("data"), &[3u8; 32], Box::new(t)).unwrap();
    let login = core.handle(&json!({"cmd": "login", "url": "https://fixture.example", "username": "x", "password": "y"}).to_string());
    let login: serde_json::Value = serde_json::from_str(&login).unwrap();
    assert_eq!(login["ok"], true, "{login}");
    let marks: serde_json::Value = serde_json::from_str(&core.handle(r#"{"cmd":"call","method":"GET","path":"/api/3/marks","body":"","opts":""}"#)).unwrap();
    assert_eq!(marks["ok"], true);
    let missing: serde_json::Value = serde_json::from_str(&core.handle(r#"{"cmd":"call","method":"GET","path":"/api/3/events","body":"","opts":""}"#)).unwrap();
    assert_eq!(missing["status"], 404);
}
