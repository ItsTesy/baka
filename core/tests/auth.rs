mod common;

use std::sync::Arc;

use baka_core::accounts::profile_id;
use common::*;
use serde_json::json;

#[test]
fn login_and_user_flow() {
    let (server, core, _dir) = setup("login");
    let res = login(&core);
    let profile = &res["profile"];
    assert_eq!(profile["id"], profile_id(BASE, "9999/TESTUSER01"));
    assert_eq!(profile["id"].as_str().unwrap().len(), 16);
    assert_eq!(profile["url"], BASE);
    assert_eq!(profile["username"], USERNAME);
    assert_eq!(profile["name"], "Testovací Žák");
    assert_eq!(profile["className"], "9.Z");
    assert_eq!(profile["userType"], "student");
    assert_eq!(profile["schoolName"], serde_json::Value::Null);
    assert_eq!(profile["active"], true);

    let reqs = server.requests();
    assert_eq!(reqs[0].method, "GET");
    assert_eq!(reqs[0].url, format!("{BASE}/api/3"));
    assert_eq!(reqs[1].url, format!("{BASE}/api/login"));
    let form = parse_form(reqs[1].body.as_deref().unwrap());
    assert_eq!(form["client_id"], "ANDR");
    assert_eq!(form["grant_type"], "password");
    assert_eq!(reqs[1].header_value("Content-Type"), Some("application/x-www-form-urlencoded"));
    assert_eq!(reqs[2].url, format!("{BASE}/api/3/user"));

    let profiles = cmd(&core, json!({"cmd": "profiles"}));
    assert_eq!(profiles.as_array().unwrap().len(), 1);
    assert_eq!(cmd(&core, json!({"cmd": "activeProfile"}))["id"], profile["id"]);

    let user = cmd(&core, json!({"cmd": "peek", "method": "GET", "path": "/api/3/user", "body": ""}));
    assert!(user["body"].as_str().unwrap().contains("TESTUSER01"));

    let marks = get(&core, "/api/3/marks");
    assert_eq!(marks["ok"], true, "{marks}");
    assert_eq!(marks["status"], 200);
    assert_eq!(marks["fromCache"], false);
    assert!(marks["body"].as_str().unwrap().contains("Testování"));
    assert!(marks["ts"].as_i64().unwrap() > 0);
    assert_eq!(server.state().password_grants, 1);
}

#[test]
fn login_errors() {
    let (server, core, _dir) = setup("login-errors");
    let bad = cmd(&core, json!({"cmd": "login", "url": BASE, "username": USERNAME, "password": "wrong"}));
    assert_eq!(bad["ok"], false);
    assert_eq!(bad["error"], "invalid_grant");
    assert_eq!(bad["message"], "Vložili jste špatné jméno nebo heslo.");

    let url = cmd(&core, json!({"cmd": "login", "url": "ftp://x", "username": USERNAME, "password": PASSWORD}));
    assert_eq!(url["error"], "bad_url");

    server.state().api_version = "3.19.0".into();
    let old = cmd(&core, json!({"cmd": "login", "url": BASE, "username": USERNAME, "password": PASSWORD}));
    assert_eq!(old["error"], "old_server");

    server.state().net_fail = true;
    let net = cmd(&core, json!({"cmd": "login", "url": BASE, "username": USERNAME, "password": PASSWORD}));
    assert_eq!(net["error"], "network");

    server.state().net_fail = false;
    server.state().down = true;
    let down = cmd(&core, json!({"cmd": "login", "url": BASE, "username": USERNAME, "password": PASSWORD}));
    assert_eq!(down["error"], "server");
    assert_eq!(cmd(&core, json!({"cmd": "profiles"})), json!([]));
}

#[test]
fn login_normalizes_pasted_login_page_url() {
    let (_server, core, _dir) = setup("login-url");
    let res = cmd(
        &core,
        json!({"cmd": "login", "url": "school.example/login", "username": USERNAME, "password": PASSWORD}),
    );
    assert_eq!(res["ok"], true, "{res}");
    assert_eq!(res["profile"]["url"], BASE);
}

#[test]
fn unauthorized_refreshes_once_and_retries() {
    let (server, core, _dir) = setup("refresh");
    login(&core);
    server.expire_access();
    let res = get(&core, "/api/3/marks");
    assert_eq!(res["ok"], true, "{res}");
    let st = server.state();
    assert_eq!(st.refresh_grants, 1);
    assert_eq!(st.password_grants, 1);
    drop(st);
    assert_eq!(server.count("GET", "/api/3/marks"), 2);
}

#[test]
fn refresh_failure_falls_back_to_password_login() {
    let (server, core, _dir) = setup("relogin");
    login(&core);
    server.expire_access();
    server.revoke_refresh();
    let res = get(&core, "/api/3/marks");
    assert_eq!(res["ok"], true, "{res}");
    let st = server.state();
    assert_eq!(st.refresh_grants, 1);
    assert_eq!(st.password_grants, 2);
}

#[test]
fn relogin_invalid_grant() {
    let (server, core, _dir) = setup("auth-required");
    login(&core);
    get(&core, "/api/3/marks");
    server.expire_access();
    server.revoke_refresh();
    server.state().password = "changed-by-user".into();
    let res = get(&core, "/api/3/marks");
    assert_eq!(res["ok"], false);
    assert_eq!(res["authRequired"], true);
    assert_eq!(res["status"], 401);
    assert_eq!(cmd(&core, json!({"cmd": "activeProfile"}))["authRequired"], true);

    let grants = server.state().password_grants;
    let again = get(&core, "/api/3/marks");
    assert_eq!(again["authRequired"], true);
    assert_eq!(server.state().password_grants, grants, "a dead session must not retry the stored password");

    server.state().password = PASSWORD.into();
    login(&core);
    assert_eq!(cmd(&core, json!({"cmd": "activeProfile"}))["authRequired"], false);
    assert_eq!(get(&core, "/api/3/marks")["ok"], true);
}

#[test]
fn rotated_refresh_token_survives_restart() {
    let server = FakeServer::new();
    let dir = temp_dir("rotation");
    {
        let core = core_at(&dir, &server);
        login(&core);
        server.expire_access();
        assert_eq!(get(&core, "/api/3/marks")["ok"], true);
        assert_eq!(server.state().refresh_grants, 1);
    }
    server.expire_access();
    server.state().password = "not-the-stored-one".into();
    let core = core_at(&dir, &server);
    let res = get(&core, "/api/3/marks");
    assert_eq!(res["ok"], true, "the second refresh must use the rotated token: {res}");
    let st = server.state();
    assert_eq!(st.refresh_grants, 2);
    assert_eq!(st.password_grants, 1);
    assert!(st.redeemed.contains("ref-1") && st.redeemed.contains("ref-2"));
}

#[test]
fn concurrent_calls_share_one_refresh() {
    let (server, core, _dir) = setup("concurrent");
    login(&core);
    server.expire_access();
    server.state().token_delay_ms = 50;
    let core = Arc::new(core);
    let handles: Vec<_> = (0..8)
        .map(|i| {
            let core = core.clone();
            std::thread::spawn(move || {
                let mut oks = 0;
                for j in 0..10 {
                    let path = if (i + j) % 2 == 0 { "/api/3/marks" } else { "/api/3/user" };
                    if get(&core, path)["ok"] == true {
                        oks += 1;
                    }
                    if j % 3 == 0 {
                        cmd(&core, json!({"cmd": "settings"}));
                        cmd(&core, json!({"cmd": "profiles"}));
                    }
                }
                oks
            })
        })
        .collect();
    let total: i32 = handles.into_iter().map(|h| h.join().unwrap()).sum();
    assert_eq!(total, 80);
    let st = server.state();
    assert_eq!(st.refresh_grants, 1, "parallel callers must not redeem the refresh token twice");
    assert_eq!(st.password_grants, 1);
}

#[test]
fn unauthorized_write_is_not_replayed_but_read_only_post_can_retry() {
    let (server, core, _dir) = setup("retry");
    login(&core);
    server.expire_access();
    let path = "/api/3/komens/message";
    server.route("POST /api/3/komens/message", 200, "{}");
    let write = cmd(&core, json!({"cmd":"call","method":"POST","path":path,"opts":{"cache":true}}));
    assert_eq!(write["authRequired"], true);
    assert_eq!(server.count("POST", path), 1);
    assert_eq!(get(&core, "/api/3/marks")["ok"], true);
    server.expire_access();
    let read = "/api/3/komens/messages/received";
    let result = cmd(&core, json!({"cmd":"call","method":"POST","path":read}));
    assert_eq!(result["ok"], true);
    assert_eq!(server.count("POST", read), 2);
}

#[test]
fn central_denial_is_not_idle_and_never_replays_a_write() {
    let (server, core, _dir) = setup("central-denial");
    login(&core);
    let status = "CENTRAL GET /api/v1/Emergency/Status";
    server.route(status, 403, "");
    let denied = get(&core, baka_core::canon::CENTRAL_STATUS);
    assert_eq!(denied["status"], 403);
    assert_eq!(denied["authRequired"], true);
    assert_eq!(server.state().refresh_grants, 1);
    server.route(status, 200, r#"{"EmergencyUserKey":"synthetic"}"#);
    server.route("CENTRAL PUT /api/v1/User/SetUserStatus", 401, "");
    let call = json!({"cmd":"call","method":"PUT","path":"central:/api/v1/User/SetUserStatus"});
    let result = cmd(&core, call.clone());
    assert_eq!(result["authRequired"], true);
    server.route(status, 401, "");
    assert_eq!(cmd(&core, call)["authRequired"], true);
    let writes = server.requests().into_iter().filter(|r| r.method == "PUT").collect::<Vec<_>>();
    assert_eq!(writes.len(), 1);
    assert_eq!(writes[0].header_value("Authorization"), None);
    assert_eq!(writes[0].header_value("EmergencyUserKey"), Some("synthetic"));
}

#[test]
fn global_handle_without_init_reports_error() {
    let out: serde_json::Value = serde_json::from_str(&baka_core::handle(r#"{"cmd":"profiles"}"#)).unwrap();
    assert_eq!(out["ok"], false);
}

#[test]
fn bad_commands_never_panic() {
    let (_server, core, _dir) = setup("bad-cmd");
    for input in ["", "{", "[]", r#"{"cmd":"nope"}"#, r#"{"cmd":"call"}"#, r#"{"cmd":"call","method":"GET","path":"/api/3/marks"}"#] {
        let out: serde_json::Value = serde_json::from_str(&core.handle(input)).unwrap();
        assert_eq!(out["ok"], false, "{input} -> {out}");
    }
}
