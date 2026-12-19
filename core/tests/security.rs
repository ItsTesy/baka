mod common;

use baka_core::Core;
use common::*;
use serde_json::json;

#[test]
fn bad_paths() {
    let (server, core, _dir) = setup("paths");
    login(&core);
    let bad = [
        "https://evil.example/api/3/marks",
        "//evil.example/api/3/marks",
        "/api/2/marks",
        "/api/login",
        "/api/30",
        "/api/3x",
        "api/3/marks",
        "/api/3/../login",
        "/api/3/%2e%2e/login",
        "/api/3/%2E%2E/%2E%2E/x",
        "/api/3/a%2fb",
        "/api/3//marks",
        "/api/3/marks#frag",
        "/api/3/mar\\ks",
        "/api/3/marks%zz",
        "/api/3/marks\n",
        "@evil.example/api/3/marks",
        "central:/api/v1/emergency",
        "central:/api/v2/x",
    ];
    for path in bad {
        let res = get(&core, path);
        assert_eq!(res["ok"], false, "{path} was accepted");
        assert_eq!(res["authRequired"], false);
    }
    let central = get(&core, "central:/api/v1/emergency");
    assert!(central["error"].as_str().unwrap().contains("central"));

    server.route("GET /api/3", 200, "{\"ApiVersion\":\"3.52.1\"}");
    assert_eq!(get(&core, "/api/3")["ok"], true, "the api info path is allowed");

    server.route("GET /api/3/subjects/themes/%208", 200, "{\"Themes\":[]}");
    assert_eq!(get(&core, "/api/3/subjects/themes/%208")["ok"], true, "encoded ids must not be encoded twice");
    assert_eq!(get(&core, "/api/3/subjects/themes/ 8")["ok"], true, "raw spaces are encoded once");
    server.route("GET /api/3/komens/attachment/a%7Cb", 200, "\"x\"");
    assert_eq!(get(&core, "/api/3/komens/attachment/a|b")["ok"], true);

    for req in server.requests() {
        if req.header_value("Authorization").is_some() {
            let ok = req.url == format!("{BASE}/api/3") || req.url.starts_with(&format!("{BASE}/api/3/"));
            assert!(ok, "token sent to {}", req.url);
        }
        assert!(req.header_value("EmergencyUserKey").is_none());
        assert!(req.url.starts_with(BASE), "request left the school host: {}", req.url);
    }
}

#[test]
fn public_get_is_limited_to_the_directory() {
    let (server, core, _dir) = setup("public");
    for url in [
        "https://school.example/api/3/marks",
        "http://sluzby.bakalari.cz/api/v1/municipality",
        "https://sluzby.bakalari.cz.evil.example/api",
        "https://evil.example/?https://sluzby.bakalari.cz/",
    ] {
        let res = cmd(&core, json!({"cmd": "publicGet", "url": url}));
        assert_eq!(res["ok"], false, "{url}");
    }
    assert!(server.requests().is_empty());
}

#[test]
fn secrets_are_encrypted_at_rest() {
    let (server, core, dir) = setup("secrets");
    login(&core);
    server.expire_access();
    get(&core, "/api/3/marks");
    let raw = std::fs::read_to_string(dir.join("accounts.json")).unwrap();
    assert!(!raw.contains(PASSWORD), "password stored in clear text");
    for n in 1..=server.state().issued {
        assert!(!raw.contains(&format!("ref-{n}")), "refresh token stored in clear text");
        assert!(!raw.contains(&format!("acc-{n}")), "access token persisted");
    }
    for entry in walk(&dir) {
        let bytes = std::fs::read(&entry).unwrap();
        let text = String::from_utf8_lossy(&bytes);
        assert!(!text.contains(PASSWORD), "password found in {}", entry.display());
    }

    let other_key = Core::new(&dir, &[9u8; 32], Box::new(Fake(server.clone()))).unwrap();
    server.expire_access();
    let res = get(&other_key, "/api/3/marks");
    assert_eq!(res["authRequired"], true, "a different key must not decrypt the secrets: {res}");
}

#[test]
fn key_length_is_enforced() {
    let dir = temp_dir("short-key");
    assert!(Core::new(&dir, &[1u8; 16], Box::new(Fake(FakeServer::new()))).is_err());
}

fn walk(dir: &std::path::Path) -> Vec<std::path::PathBuf> {
    let mut out = Vec::new();
    for e in std::fs::read_dir(dir).unwrap().flatten() {
        let p = e.path();
        if p.is_dir() { out.extend(walk(&p)) } else { out.push(p) }
    }
    out
}
