mod common;

use baka_core::http::CENTRAL_BASE;
use common::*;
use serde_json::{Value, json};

const STATUS: &str = "central:/api/v1/Emergency/Status";

fn call(core: &baka_core::Core, method: &str, path: &str, body: Value) -> Value {
    cmd(core, json!({"cmd": "call", "method": method, "path": path, "body": body.to_string(), "opts": "{}"}))
}

fn active_status() -> String {
    json!({
        "EmergencyId": "em-1",
        "EmergencyUserKey": "user-key-1",
        "CustomFirebaseJwt": "jwt",
        "StartTime": "2026-10-02T09:12:00+02:00",
        "IncidentType": "EvacuationDrill",
        "FirstNotificationTitle": "Cvičná evakuace",
        "FirstNotificationText": "Text",
    })
    .to_string()
}

fn central_requests(server: &FakeServer, route: &str) -> Vec<baka_core::http::Request> {
    let url = format!("{CENTRAL_BASE}{route}");
    server.requests().into_iter().filter(|r| r.url.split('?').next() == Some(url.as_str())).collect()
}

#[test]
fn central_auth() {
    let (server, core, _dir) = setup("central-auth");
    login(&core);
    server.route("CENTRAL GET /api/v1/Emergency/Status", 200, &active_status());
    let res = get(&core, STATUS);
    assert_eq!(res["ok"], true, "{res}");
    let body: Value = serde_json::from_str(res["body"].as_str().unwrap()).unwrap();
    assert_eq!(body["EmergencyId"], "em-1");
    assert!(body.get("EmergencyUserKey").is_none() && body.get("CustomFirebaseJwt").is_none());
    let status = central_requests(&server, "/api/v1/Emergency/Status");
    assert!(status[0].header_value("Authorization").is_some_and(|h| h.starts_with("Bearer ")));
    assert!(status[0].header_value("EmergencyUserKey").is_none());

    server.route("CENTRAL POST /api/v1/Emergency/SendNotification", 200, "");
    let res = call(&core, "POST", "central:/api/v1/Emergency/SendNotification", json!({"Text": "Ahoj"}));
    assert_eq!(res["ok"], true, "{res}");
    let sent = central_requests(&server, "/api/v1/Emergency/SendNotification");
    assert_eq!(sent.len(), 1);
    assert_eq!(sent[0].header_value("EmergencyUserKey"), Some("user-key-1"));
    assert!(sent[0].header_value("Authorization").is_none(), "bearer token leaked to a key call");
    assert_eq!(sent[0].body.as_deref(), Some(br#"{"Text":"Ahoj"}"#.as_slice()));

    server.route("CENTRAL GET /api/v1/Emergency/ParticipantSelection?id=CL-4A", 200, r#"{"Items":[]}"#);
    let res = get(&core, "central:/api/v1/Emergency/ParticipantSelection?id=CL-4A");
    assert_eq!(res["ok"], true, "{res}");

    server.route("CENTRAL POST /api/v1/Emergency/End", 200, "");
    assert_eq!(call(&core, "POST", "central:/api/v1/Emergency/End", Value::Null)["ok"], true);
    server.route("CENTRAL GET /api/v1/Emergency/Status", 404, "");
    let res = call(&core, "PUT", "central:/api/v1/User/SetUserStatus", json!({"IsParticipantSafe": true}));
    assert_eq!(res["ok"], false);
    assert_eq!(res["error"], "no active emergency");
    assert!(central_requests(&server, "/api/v1/User/SetUserStatus").is_empty(), "sent without a key");
}

#[test]
fn key_fetched_once() {
    let (server, core, _dir) = setup("central-probe");
    login(&core);
    server.route("CENTRAL GET /api/v1/Emergency/Status", 200, &active_status());
    server.route("CENTRAL PUT /api/v1/User/SetUserStatus", 200, "");
    let res = call(&core, "PUT", "central:/api/v1/User/SetUserStatus", json!({"IsParticipantSafe": true}));
    assert_eq!(res["ok"], true, "{res}");
    assert_eq!(central_requests(&server, "/api/v1/Emergency/Status").len(), 1);

    server.state().net_fail = true;
    let res = get(&core, STATUS);
    assert_eq!(res["ok"], false);
    assert_eq!(res["offline"], true);
    assert_eq!(res["fromCache"], false, "emergency status must not come from the cache");
}

#[test]
fn start_emergency_keeps_the_key_out_of_the_body() {
    let (server, core, _dir) = setup("central-start");
    login(&core);
    let resp = json!({"EmergencyUserKey": "start-key", "CustomFirebaseJwt": "j", "NotificationCount": 5, "SuccessCount": 4});
    server.route("POST /api/3/emergency/startemergency", 200, &resp.to_string());
    let res = call(&core, "POST", "/api/3/emergency/startemergency", json!({"IsWholeSchoolParticipating": true}));
    let body: Value = serde_json::from_str(res["body"].as_str().unwrap()).unwrap();
    assert_eq!(body, json!({"NotificationCount": 5, "SuccessCount": 4}));
    server.route("CENTRAL POST /api/v1/Emergency/SendNotification", 200, "");
    assert_eq!(call(&core, "POST", "central:/api/v1/Emergency/SendNotification", json!({"Text": "x"}))["ok"], true);
    let sent = central_requests(&server, "/api/v1/Emergency/SendNotification");
    assert_eq!(sent[0].header_value("EmergencyUserKey"), Some("start-key"));
    assert!(central_requests(&server, "/api/v1/Emergency/Status").is_empty());
}

#[test]
fn only_allowlisted_central_calls_pass() {
    let (server, core, _dir) = setup("central-allow");
    login(&core);
    let refused = [
        ("GET", "central:/api/v1/User/SigningFirebaseToken"),
        ("PUT", "central:/api/v1/User/RegisterNotificationToken"),
        ("GET", "central:/api/v1/Emergency/Sol/Status"),
        ("POST", "central:/api/v1/Emergency/Status"),
        ("GET", "central:/api/v1/Emergency/Status?x=1"),
        ("GET", "central:/api/v1/emergency/status"),
        ("GET", "central:/api/v1/Emergency/../User/SigningFirebaseToken"),
        ("GET", "central:https://evil.example/api/v1/Emergency/Status"),
    ];
    for (method, path) in refused {
        let res = call(&core, method, path, Value::Null);
        assert_eq!(res["ok"], false, "{method} {path} was accepted");
    }
    let dl = cmd(&core, json!({"cmd": "download", "path": STATUS, "filename": "x"}));
    assert_eq!(dl["ok"], false);
    assert!(server.requests().iter().all(|r| !r.url.starts_with(CENTRAL_BASE)));
}

fn parent_user() -> String {
    json!({
        "UserUID": "UPAR/1",
        "UserType": "parents",
        "FullUserName": "Rodič Test",
        "Class": null,
        "Students": [
            {"FullName": "Dítě První, 7.A", "Class": {"Id": "ZA", "Abbrev": "7.A", "Name": "7.A"}},
            {"FullName": "Dítě Druhé, 3.B", "Class": {"Id": "ZB", "Abbrev": "3.B", "Name": "3.B"}}
        ],
        "EnabledModules": [{"Module": "komens", "Rights": []}, {"Module": "TIMETABLE", "Rights": []}],
        "SettingModules": {"Common": {"ActualSemester": {"SemesterId": "1"}}}
    })
    .to_string()
}

#[test]
fn parent_profile_lists_children_and_semester() {
    let (server, core, _dir) = setup("parent-profile");
    server.route("GET /api/3/user", 200, &parent_user());
    let res = login(&core);
    let p = &res["profile"];
    assert_eq!(p["userType"], "parents");
    assert_eq!(p["className"], "7.A");
    assert_eq!(p["students"], json!(["Dítě První, 7.A", "Dítě Druhé, 3.B"]));
    assert_eq!(p["semesterId"], "1");
    assert_eq!(p["studentId"], Value::Null);

    let mut changed: Value = serde_json::from_str(&parent_user()).unwrap();
    changed["Students"].as_array_mut().unwrap().pop();
    server.route("GET /api/3/user", 200, &changed.to_string());
    get(&core, "/api/3/user");
    let active = cmd(&core, json!({"cmd": "activeProfile"}));
    assert_eq!(active["students"], json!(["Dítě První, 7.A"]));
}

#[test]
fn role_modules() {
    let (server, core, _dir) = setup("role-sync");
    server.route("GET /api/3/user", 200, &parent_user());
    login(&core);
    cmd(&core, json!({"cmd": "setSetting", "key": "notify", "value": {"events": true}}));
    cmd(&core, json!({"cmd": "sync", "now": "2026-10-05T07:00:00"}));
    assert_eq!(server.count("GET", "/api/3/marks"), 0);
    assert_eq!(server.count("GET", "/api/3/events"), 0);
    assert!(server.requests().iter().all(|r| !r.url.contains("/api/3/homeworks")));
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-05"), 1);
    assert_eq!(server.count("POST", "/api/3/komens/messages/received"), 0);
    assert_eq!(server.count("POST", "/api/3/komens/messages/noticeboard"), 0);

    let mut user: Value = serde_json::from_str(&parent_user()).unwrap();
    user["EnabledModules"][0]["Rights"] = json!(["ShowReceivedMessages"]);
    server.route("GET /api/3/user", 200, &user.to_string());
    get(&core, "/api/3/user");
    cmd(&core, json!({"cmd": "sync", "now": "2026-10-05T07:15:00"}));
    assert_eq!(server.count("POST", "/api/3/komens/messages/received"), 1);
    assert_eq!(server.count("POST", "/api/3/komens/messages/noticeboard"), 0);
}
