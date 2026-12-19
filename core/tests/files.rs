mod common;

use common::*;
use serde_json::json;

#[test]
fn download() {
    let (server, core, dir) = setup("download");
    login(&core);
    let content = b"PK\x03\x04 fake docx".to_vec();
    server.route_full(
        "GET /api/3/komens/attachment/abc%20d",
        200,
        "application/octet-stream",
        vec![(
            "Content-Disposition".into(),
            "attachment; name=\"=?utf-8?B?w7prb2wuZG9jeA==?=\"; filename*=utf-8''%C3%BAkol%20%2F1.docx".into(),
        )],
        content.clone(),
    );
    let res = cmd(&core, json!({"cmd": "download", "path": "/api/3/komens/attachment/abc%20d", "filename": "fallback.bin"}));
    assert_eq!(res["ok"], true, "{res}");
    assert_eq!(res["name"], "1.docx");
    assert_eq!(res["mime"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    assert_eq!(res["size"], content.len());
    let file = std::path::PathBuf::from(res["file"].as_str().unwrap());
    assert!(file.starts_with(dir.join("tmp")));
    assert_eq!(std::fs::read(&file).unwrap(), content);

    let second = cmd(&core, json!({"cmd": "download", "path": "/api/3/komens/attachment/abc%20d", "filename": ""}));
    assert_eq!(second["name"], "1 (1).docx");

    server.route_full("GET /api/3/komens/attachment/plain", 200, "application/pdf", vec![], b"%PDF".to_vec());
    let named = cmd(&core, json!({"cmd": "download", "path": "/api/3/komens/attachment/plain", "filename": "Rozvrh: zima.pdf"}));
    assert_eq!(named["name"], "Rozvrh_ zima.pdf");
    assert_eq!(named["mime"], "application/pdf");

    let missing = cmd(&core, json!({"cmd": "download", "path": "/api/3/komens/attachment/nope", "filename": ""}));
    assert_eq!(missing["ok"], false);
    assert_eq!(missing["error"], "http 404");

    let outside = cmd(&core, json!({"cmd": "download", "path": "https://evil.example/x", "filename": ""}));
    assert_eq!(outside["ok"], false);
}

#[test]
fn attachment_cache_survives_restart_but_never_overrides_an_http_denial() {
    let (server, core, dir) = setup("attachment-cache");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    let path = "/api/3/komens/attachment/id?version=1";
    let key = format!("GET {path}");
    server.route_full(&key, 200, "application/pdf", vec![], vec![0, 0xff, b'\n']);
    let request = json!({"cmd":"download", "path":path, "filename":"Exam.pdf", "pid":pid});
    let online = cmd(&core, request.clone());
    std::fs::remove_file(online["file"].as_str().unwrap()).unwrap();
    server.state().net_fail = true;
    let core = core_at(&dir, &server);
    let offline = cmd(&core, request.clone());
    assert_eq!(offline["ok"], true, "{offline}");
    assert_eq!(offline["offline"], true);
    for field in ["name", "mime", "size"] {
        assert_eq!(offline[field], online[field]);
    }
    assert_eq!(std::fs::read(offline["file"].as_str().unwrap()).unwrap(), [0, 0xff, b'\n']);
    assert_eq!(cmd(&core, json!({"cmd":"download","path":"/api/3/komens/attachment/id?version=2"}))["ok"], false);
    server.state().net_fail = false;
    server.route(&key, 503, "busy");
    assert_eq!(cmd(&core, request.clone())["offline"], true);
    for status in [403, 404, 401] {
        server.route(&key, status, "denied");
        let denied = cmd(&core, request.clone());
        assert_eq!(denied["ok"], false);
        assert_eq!(denied["offline"], false);
    }
    assert_eq!(cmd(&core, json!({"cmd":"removeProfile","pid":pid})), true);
    assert!(!dir.join("tmp").join(&pid).exists());
    assert!(!dir.join("cache").join(&pid).exists());
}

#[test]
fn transfer_commands_reject_stale_profile_and_guest_never_reuses_saved_attachments() {
    let (server, core, dir) = setup("attachment-owner");
    let saved = login(&core)["profile"]["id"].clone();
    let path = "/api/3/komens/attachment/same";
    server.route_full(&format!("GET {path}"), 200, "text/plain", vec![], b"private".to_vec());
    let saved_download = json!({"cmd":"download","path":path,"pid":saved});
    assert_eq!(cmd(&core, saved_download.clone())["ok"], true);
    let guest = cmd(&core, json!({"cmd":"login","url":BASE,"username":USERNAME,"password":PASSWORD,"oneTime":true}));
    let id = guest["profile"]["id"].as_str().unwrap();
    let src = dir.join("item.txt");
    std::fs::write(&src, "item").unwrap();
    let upload = json!({"cmd":"upload","path":"/api/3/komens/attachment","file":src,"pid":saved});
    let before = server.requests().len();
    assert_eq!(cmd(&core, saved_download)["ok"], false);
    assert_eq!(cmd(&core, upload)["ok"], false);
    assert_eq!(server.requests().len(), before);
    let download = json!({"cmd":"download","path":path,"pid":id});
    assert_eq!(cmd(&core, download.clone())["ok"], true);
    assert!(!dir.join("cache").join(id).exists());
    server.state().net_fail = true;
    assert_eq!(cmd(&core, download)["ok"], false);
    assert_eq!(cmd(&core, json!({"cmd":"switchProfile","pid":saved})), true);
    assert!(!dir.join("tmp").join(id).exists());
    assert_eq!(cmd(&core, json!({"cmd":"download","path":path}))["ok"], true);
}

#[test]
fn vault_only_fetches_selected_attachments_for_the_current_saved_profile() {
    let (server, core, _) = setup("vault-access");
    let pid = login(&core)["profile"]["id"].clone();
    let path = "/api/3/komens/attachment/abc%20d";
    let save = json!({"cmd":"vault","action":"save","pid":pid,"path":path});
    let setting = |key: &str, value| {
        let r = cmd(&core, json!({"cmd":"setSetting","key":key,"value":value}));
        assert_eq!(r["ok"], true, "{r}");
    };
    let before = server.requests().len();
    assert_eq!(cmd(&core, save.clone())["ok"], false);
    setting("mod.offlineVault", json!(true));
    assert_eq!(cmd(&core, json!({"cmd":"vault","action":"received","pid":pid,"path":path}))["ok"], false);
    assert_eq!(cmd(&core, json!({"cmd":"vault","action":"save","pid":"other","path":path}))["ok"], false);
    for invalid in [
        "/api/3/user", "https://example.com/a", "/api/3/komens/attachment/", "/api/3/komens/attachment/a/b",
        "/api/3/komens/attachment/a?b", "/api/3/komens/attachment/%2E.", "/api/3/komens/attachment/%2F",
        "/api/3/komens/attachment/%252f", "/api/3/komens/attachment/x%5C", "/api/3/komens/attachment/%00",
    ] {
        let request = json!({"cmd":"vault","action":"save","pid":pid,"path":invalid});
        assert_eq!(cmd(&core, request)["ok"], false, "{invalid}");
    }
    for key in ["mod.safeMode", "mod.privacy"] {
        setting(key, json!(true));
        assert_eq!(cmd(&core, save.clone())["ok"], false);
        setting(key, json!(false));
    }
    assert_eq!(server.requests().len(), before);
    let guest = cmd(&core, json!({"cmd":"login","url":BASE,"username":USERNAME,"password":PASSWORD,"oneTime":true}));
    let guest_pid = &guest["profile"]["id"];
    let before = server.requests().len();
    assert_eq!(cmd(&core, json!({"cmd":"vault","action":"save","pid":guest_pid,"path":path}))["ok"], false);
    assert_eq!(cmd(&core, save)["ok"], false);
    assert_eq!(server.requests().len(), before);
}

#[test]
fn vault_is_private_offline_bounded_by_profile_and_does_not_restore_removed_files() {
    let (server, core, dir) = setup("vault-files");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_owned();
    for (key, value) in [
        ("mod.offlineVault".to_string(), json!(true)),
        (format!("pluginData.offlineVault.{pid}"), json!({"homework":true})),
    ] {
        assert_eq!(cmd(&core, json!({"cmd":"setSetting","key":key,"value":value}))["ok"], true);
    }
    let path = "/api/3/komens/attachment/abc%20d";
    let key = format!("GET {path}");
    let request = |action: &str| json!({"cmd":"vault","action":action,"pid":pid,"path":path,"name":"Exam.pdf"});
    assert_eq!(cmd(&core, request("homework"))["ok"], false);
    assert_eq!(cmd(&core, request("list"))["items"][0]["error"], "download_failed");
    server.route_full(&key, 200, "application/pdf", vec![], vec![0, 0xff, b'\n']);
    assert_eq!(cmd(&core, request("save"))["saved"], true);
    let before = server.requests().len();
    server.state().net_fail = true;
    let core = core_at(&dir, &server);
    assert_eq!(cmd(&core, request("homework"))["saved"], true);
    let list = cmd(&core, request("list"));
    assert_eq!(list["total"], 3);
    assert_eq!(list["items"][0]["name"], "Exam.pdf");
    assert!(list["items"][0]["file"].is_null());
    let open = cmd(&core, request("open"));
    let file = std::path::Path::new(open["file"].as_str().unwrap());
    assert!(file.starts_with(dir.join("cache").join(&pid).join("vault")));
    assert_eq!(std::fs::read(file).unwrap(), [0, 0xff, b'\n']);
    assert_eq!(cmd(&core, request("remove"))["ok"], true);
    assert!(!file.exists());
    assert_eq!(cmd(&core, request("homework"))["skipped"], true);
    assert_eq!(cmd(&core, request("open"))["ok"], false);
    assert_eq!(server.requests().len(), before);
    server.state().net_fail = false;
    assert_eq!(cmd(&core, request("save"))["ok"], true);
    assert_ne!(cmd(&core, request("open"))["file"], open["file"]);
    assert_eq!(cmd(&core, request("clear"))["ok"], true);
    assert!(!dir.join("cache").join(&pid).join("vault").exists());
    assert_eq!(cmd(&core, request("save"))["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd":"removeProfile","pid":pid})), true);
    assert!(!dir.join("cache").join(&pid).exists());
    assert_eq!(cmd(&core, request("open"))["ok"], false);
}

#[test]
fn upload() {
    let (server, core, dir) = setup("upload");
    login(&core);
    server.route("POST /api/3/komens/attachment", 200, "\"agep123\"");
    let src = dir.join("poznámka.txt");
    std::fs::write(&src, "obsah souboru").unwrap();
    let res = cmd(&core, json!({"cmd": "upload", "path": "/api/3/komens/attachment", "file": src.to_string_lossy(), "name": "", "mime": ""}));
    assert_eq!(res["ok"], true, "{res}");
    assert_eq!(res["body"], "\"agep123\"");
    assert_eq!(serde_json::from_str::<String>(res["body"].as_str().unwrap()).unwrap(), "agep123");
    assert_eq!(res["name"], "poznámka.txt");
    assert_eq!(res["mime"], "text/plain");
    assert_eq!(res["size"], "obsah souboru".len());

    let req = server.requests().into_iter().find(|r| r.url.ends_with("/komens/attachment")).unwrap();
    let ct = req.header_value("Content-Type").unwrap().to_string();
    let boundary = ct.strip_prefix("multipart/form-data; boundary=").unwrap();
    let body = String::from_utf8(req.body.unwrap()).unwrap();
    assert!(body.starts_with(&format!("--{boundary}\r\n")));
    assert!(body.contains("Content-Disposition: form-data; name=\"file\"; filename=\"poznámka.txt\"\r\n"));
    assert!(body.contains("Content-Type: text/plain\r\n\r\nobsah souboru\r\n"));
    assert!(body.ends_with(&format!("--{boundary}--\r\n")));

    let gone = cmd(&core, json!({"cmd": "upload", "path": "/api/3/komens/attachment", "file": dir.join("missing").to_string_lossy()}));
    assert_eq!(gone["ok"], false);
}
