mod common;

use baka_core::http;
use common::*;
use serde_json::json;

// the offline switch is process wide so this binary holds a single test
#[test]
fn offline_and_outage_fall_back_to_cache() {
    let (server, core, _dir) = setup("offline");
    login(&core);
    let fresh = get(&core, "/api/3/marks");
    assert_eq!(fresh["ok"], true);
    let komens = cmd(&core, json!({"cmd": "call", "method": "POST", "path": "/api/3/komens/messages/received", "body": "", "opts": ""}));
    assert_eq!(komens["ok"], true);

    server.state().down = true;
    let down = get(&core, "/api/3/marks");
    assert_eq!(down["ok"], true, "{down}");
    assert_eq!(down["fromCache"], true);
    assert_eq!(down["offline"], true);
    assert_eq!(down["body"], fresh["body"]);
    assert_eq!(down["ts"], fresh["ts"]);
    let komens_down = cmd(&core, json!({"cmd": "call", "method": "POST", "path": "/api/3/komens/messages/received", "body": "", "opts": ""}));
    assert_eq!(komens_down["fromCache"], true);

    let uncached = get(&core, "/api/3/events");
    assert_eq!(uncached["ok"], false);
    assert_eq!(uncached["offline"], true);
    assert_eq!(uncached["status"], 503);

    let write = cmd(&core, json!({"cmd": "call", "method": "PUT", "path": "/api/3/komens/message/1/mark-as-read", "body": "", "opts": {}}));
    assert_eq!(write["ok"], false);
    assert_eq!(write["fromCache"], false);

    server.state().down = false;
    server.state().net_fail = true;
    let net = get(&core, "/api/3/marks");
    assert_eq!(net["fromCache"], true);
    assert_eq!(net["offline"], true);
    server.state().net_fail = false;

    let no_cache = cmd(&core, json!({"cmd": "call", "method": "GET", "path": "/api/3/marks", "body": "", "opts": {"cache": false}}));
    assert_eq!(no_cache["ok"], true);

    let before = server.requests().len();
    http::set_offline(true);
    let off = get(&core, "/api/3/marks");
    assert_eq!(off["ok"], true);
    assert_eq!(off["fromCache"], true);
    assert_eq!(off["offline"], true);
    let missing = get(&core, "/api/3/subjects");
    assert_eq!(missing["ok"], false);
    assert_eq!(missing["offline"], true);
    assert!(missing["error"].as_str().unwrap().contains("offline"));
    let public = cmd(&core, json!({"cmd": "publicGet", "url": "https://sluzby.bakalari.cz/api/v1/municipality"}));
    assert_eq!(public["ok"], false);
    assert_eq!(server.requests().len(), before, "offline mode must not touch the transport");
    http::set_offline(false);

    assert_eq!(get(&core, "/api/3/marks")["fromCache"], false);
}
