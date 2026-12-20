mod common;

use common::*;
use serde_json::json;

#[test]
fn unreadable_store_does_not_reset_lock_or_discard_saved_profiles() {
    let (server, core, dir) = setup("store-recovery");
    let id = login(&core)["profile"]["id"].clone();
    assert_eq!(cmd(&core, json!({"cmd":"setSetting", "key":"mod.appLock", "value":true}))["ok"], true);
    drop(core);
    for name in ["settings.json", "accounts.json"] {
        let path = dir.join(name);
        let backup = std::fs::read(&path).unwrap();
        for broken in ["{", "[]", "null"] {
            std::fs::write(&path, broken).unwrap();
            assert!(baka_core::Core::with_http(&dir, &KEY).is_err());
            assert_eq!(std::fs::read_to_string(&path).unwrap(), broken);
        }
        std::fs::remove_file(&path).unwrap();
        std::fs::create_dir(&path).unwrap();
        assert!(baka_core::Core::with_http(&dir, &KEY).is_err());
        std::fs::remove_dir(&path).unwrap();
        std::fs::write(&path, backup).unwrap();
    }
    let restored = core_at(&dir, &server);
    assert_eq!(restored.setting("mod.appLock"), true);
    assert_eq!(cmd(&restored, json!({"cmd":"activeProfile"}))["id"], id);
}

#[test]
fn remove_profile() {
    let (_server, core, dir) = setup("remove");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    get(&core, "/api/3/marks");
    std::fs::write(dir.join("sync").join(format!("{pid}.json")), "{}").unwrap();
    assert!(dir.join("cache").join(&pid).exists());

    let notes = format!("pluginData.lessonNotes.{pid}");
    let save = json!({"cmd": "setSetting", "key": notes, "value": {"lesson": "private"}});
    assert_eq!(cmd(&core, save.clone())["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd":"settings"}))[&notes]["lesson"], "private");
    assert!(!std::fs::read_to_string(dir.join("settings.json")).unwrap().contains("private"));
    assert_eq!(cmd(&core, json!({"cmd": "removeProfile", "pid": "../cache"})), json!(true));
    assert!(dir.join("cache").exists());

    assert_eq!(cmd(&core, json!({"cmd": "removeProfile", "pid": pid})), json!(true));
    assert!(!dir.join("cache").join(&pid).exists());
    assert!(!dir.join("sync").join(format!("{pid}.json")).exists());
    assert!(core.setting(&notes).is_null());
    assert_eq!(cmd(&core, save)["ok"], false);
    assert_eq!(cmd(&core, json!({"cmd": "profiles"})), json!([]));
    assert_eq!(cmd(&core, json!({"cmd": "activeProfile"})), serde_json::Value::Null);
    let raw = std::fs::read_to_string(dir.join("accounts.json")).unwrap();
    assert!(!raw.contains(&pid));
    let res = get(&core, "/api/3/marks");
    assert_eq!(res["ok"], false);
    assert_eq!(res["authRequired"], true);
}

#[test]
fn switch_profile_only_accepts_known_ids() {
    let (_server, core, _dir) = setup("switch");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    assert_eq!(cmd(&core, json!({"cmd": "switchProfile", "pid": "0000000000000000"})), json!(false));
    assert_eq!(cmd(&core, json!({"cmd": "switchProfile", "pid": pid})), json!(true));
}

#[test]
fn settings() {
    let (server, core, dir) = setup("settings");
    let s = cmd(&core, json!({"cmd": "settings"}));
    assert_eq!(s["language"], "en");
    assert_eq!(s["notify"]["events"], false);
    assert_eq!(s["notify"]["timetable"], true);
    assert_eq!(s["home.today"], true);

    assert_eq!(cmd(&core, json!({"cmd": "setSetting", "key": "syncMinutes", "value": 15}))["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd": "setSetting", "key": "syncMinutes", "value": 7}))["ok"], false);
    assert_eq!(cmd(&core, json!({"cmd": "setSetting", "key": "language", "valueJson": "\"uk\""}))["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd": "setSetting", "key": "notify", "value": {"events": true}}))["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd": "setSetting", "key": "marks.sort", "value": "date"}))["ok"], true);
    assert_eq!(cmd(&core, json!({"cmd": "setSetting", "key": "theme", "value": 3}))["ok"], false);

    let reopened = core_at(&dir, &server);
    let s = cmd(&reopened, json!({"cmd": "settings"}));
    assert_eq!(s["syncMinutes"], 15);
    assert_eq!(s["language"], "uk");
    assert_eq!(s["notify"]["events"], true);
    assert_eq!(s["notify"]["marks"], true);
    assert_eq!(s["marks.sort"], "date");

    assert_eq!(cmd(&reopened, json!({"cmd": "setSetting", "key": "language", "value": null}))["ok"], true);
    assert_eq!(cmd(&reopened, json!({"cmd": "settings"}))["language"], "en");
}

#[test]
fn personal_mod_data_only_reopens_for_its_owner() {
    let (server, core, dir) = setup("mod-data");
    let id = login(&core)["profile"]["id"].as_str().unwrap().to_owned();
    let keys = ["homeworkLogger", "teacherAliases", "messageTemplates", "gradeSpoilers", "calendarExport"]
        .map(|name| format!("pluginData.{name}.{id}"));
    for key in &keys {
        assert_eq!(cmd(&core, json!({"cmd":"setSetting","key":key,"value":["private record"]}))["ok"], true);
    }
    assert!(!std::fs::read_to_string(dir.join("settings.json")).unwrap().contains("private record"));
    let reopened = core_at(&dir, &server);
    let restored = cmd(&reopened, json!({"cmd":"settings"}));
    let guest = cmd(&reopened, json!({"cmd":"login","url":BASE,"username":USERNAME,"password":PASSWORD,"oneTime":true}));
    assert_eq!(guest["ok"], true);
    assert_ne!(guest["profile"]["id"], id);
    let other = cmd(&reopened, json!({"cmd":"settings"}));
    for key in &keys {
        assert_eq!(restored[key], json!(["private record"]));
        assert!(other[key].is_null());
    }
}

#[test]
fn failed_private_record_write_preserves_the_last_saved_snapshot() {
    let (_server, core, dir) = setup("private-write-failure");
    let pid = login(&core)["profile"]["id"].as_str().unwrap().to_owned();
    let key = format!("pluginData.schoolRecords.{pid}");
    let save = |message: &str| cmd(&core, json!({"cmd":"setSetting", "key":key, "value":{"message":message}}));
    assert_eq!(save("old record")["ok"], true);
    let path = dir.join("settings.json");
    assert!(!std::fs::read_to_string(&path).unwrap().contains("old record"));
    std::fs::rename(&path, dir.join("backup.json")).unwrap();
    std::fs::create_dir(&path).unwrap();
    assert_eq!(save("new record")["ok"], false);
    assert_eq!(cmd(&core, json!({"cmd":"settings"}))[&key]["message"], "old record");
}

#[test]
fn one_time_login_isolated_even_for_a_saved_user() {
    let (server, core, dir) = setup("guest");
    let saved = login(&core)["profile"].clone();
    assert_eq!(saved["oneTime"], false);
    let disk = std::fs::read(dir.join("accounts.json")).unwrap();
    let once = json!({"cmd":"login", "url":BASE, "username":USERNAME, "password":PASSWORD, "oneTime":true});
    let guest = cmd(&core, once.clone())["profile"].clone();
    let id = guest["id"].as_str().unwrap();
    assert_ne!(guest["id"], saved["id"]);
    assert_eq!(guest["oneTime"], true);
    assert_eq!(cmd(&core, json!({"cmd":"settings"}))["login.oneTime"], json!([id]));
    let list = cmd(&core, json!({"cmd":"profiles"}));
    assert_eq!(list[0]["active"], false);
    assert_eq!(list[1], guest);
    assert_eq!(core.profiles().len(), 1);
    assert_eq!(core.profiles()[0].id, saved["id"].as_str().unwrap());
    assert_eq!(get(&core, "/api/3/marks")["ok"], true);
    server.expire_access();
    assert_eq!(get(&core, "/api/3/marks")["authRequired"], true);
    assert_eq!(server.state().refresh_grants, 0);
    assert_eq!(server.state().password_grants, 2);
    assert_eq!(cmd(&core, once)["profile"]["id"], id);
    assert_eq!(get(&core, "/api/3/marks")["ok"], true);
    assert!(!dir.join("cache").join(id).exists());
    assert_eq!(std::fs::read(dir.join("accounts.json")).unwrap(), disk);
    assert_eq!(core_at(&dir, &server).active_profile_id().unwrap(), saved["id"].as_str().unwrap());
    assert_eq!(cmd(&core, json!({"cmd":"removeProfile","pid":id})), true);
    assert_eq!(cmd(&core, json!({"cmd":"activeProfile"})), saved);
    assert_eq!(get(&core, "/api/3/marks")["ok"], true);
    assert_eq!(server.state().refresh_grants, 1);
}

#[test]
fn guest_only_session_cannot_sync_or_survive_exit() {
    let (server, core, dir) = setup("guest-only");
    let guest = cmd(&core, json!({"cmd":"login", "url":BASE, "username":USERNAME, "password":PASSWORD, "oneTime":true}));
    let id = guest["profile"]["id"].as_str().unwrap();
    let result = cmd(&core, json!({"cmd":"setSetting","key":"personal.pid","value":id}));
    assert_eq!(result["ok"], false);
    assert!(!dir.join("settings.json").exists());
    let before = server.requests().len();
    cmd(&core, json!({"cmd":"sync", "manual":true}));
    assert_eq!(server.requests().len(), before);
    assert!(!dir.join("accounts.json").exists());
    assert!(!dir.join("sync").join(format!("{id}.json")).exists());
    assert!(core.profiles().is_empty());
    assert_eq!(cmd(&core, json!({"cmd":"endOneTime"})), true);
    assert!(core.active_profile_id().is_none());
    assert!(core.profile(id).is_none());
}

#[test]
fn draft_recovery_is_encrypted_and_only_visible_to_its_saved_profile() {
    let (server, core, dir) = setup("drafts");
    let id = login(&core)["profile"]["id"].as_str().unwrap().to_owned();
    let draft = format!("komens.draft.{id}");
    let queue = format!("komens.conceptQueue.{id}");
    let path = dir.join("settings.json");
    let old = json!({"note":{"state":{"html":"private reason"}}});
    let pending = json!([{"localId":"private queue entry"}]);
    std::fs::write(&path, json!({(draft.clone()): old, (queue.clone()): pending}).to_string()).unwrap();
    let core = core_at(&dir, &server);
    let read = || cmd(&core, json!({"cmd":"settings"}));
    assert_eq!(read()[&draft], old);
    assert_eq!(read()[&queue], pending);
    assert!(!std::fs::read_to_string(&path).unwrap().contains("private"));
    let edited = json!({"note":{"state":{"html":"private replacement"}}});
    assert_eq!(cmd(&core, json!({"cmd":"setSetting","key":draft,"value":edited}))["ok"], true);
    assert!(!std::fs::read_to_string(&path).unwrap().contains("private"));
    let guest = cmd(&core, json!({"cmd":"login","url":BASE,"username":USERNAME,"password":PASSWORD,"oneTime":true}));
    assert_eq!(guest["ok"], true);
    assert!(read()[&draft].is_null() && read()[&queue].is_null());
    server.route("GET /api/3/user", 200, r#"{"UserUID":"OTHER"}"#);
    login(&core);
    assert!(read()[&draft].is_null() && read()[&queue].is_null());
    assert_eq!(cmd(&core, json!({"cmd":"switchProfile","pid":id})), true);
    assert_eq!(read()[&draft], edited);
    let mut swapped: serde_json::Value = serde_json::from_slice(&std::fs::read(&path).unwrap()).unwrap();
    swapped[&queue] = swapped[&draft].clone();
    std::fs::write(&path, swapped.to_string()).unwrap();
    let reopened = core_at(&dir, &server);
    let restored = cmd(&reopened, json!({"cmd":"settings"}));
    assert_eq!(restored[&draft], edited);
    assert!(restored[&queue].is_null());
}

#[test]
fn legacy_guest_removed_before_sync_without_erasing_unowned_drafts() {
    let (server, core, dir) = setup("legacy-once");
    let id = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    let draft = format!("komens.draft.{id}");
    let prefs = json!({
        "login.oneTime":[id], "komens.draft":"unowned", (draft.clone()):"guest",
        "homework.toggleDenied":{(id.clone()):true, "other":true},
        (format!("notify.{id}")):{"marks":true}
    });
    std::fs::write(dir.join("settings.json"), prefs.to_string()).unwrap();
    let reopened = core_at(&dir, &server);
    assert!(reopened.profiles().is_empty());
    let before = server.requests().len();
    cmd(&reopened, json!({"cmd":"sync"}));
    assert_eq!(server.requests().len(), before);
    assert!(!dir.join("cache").join(&id).exists());
    let raw = std::fs::read_to_string(dir.join("settings.json")).unwrap();
    assert!(!raw.contains(&id) && !raw.contains("login.oneTime"));
    assert_eq!(reopened.setting("komens.draft"), "unowned");
    assert!(cmd(&reopened, json!({"cmd":"settings"}))["komens.draft"].is_null());
    assert_eq!(reopened.setting("homework.toggleDenied"), json!({"other":true}));
    assert_eq!(cmd(&reopened, json!({"cmd":"setSetting", "key":draft, "value":"late"}))["ok"], false);
}

#[test]
fn inactive_profile_cannot_dispatch_or_peek_and_counts_are_per_profile() {
    let (server, core, _dir) = setup("bound");
    let first = login(&core)["profile"]["id"].clone();
    server.route("GET /api/3/komens/messages/unread", 200, r#"{"ReceivedCount":2,"NoticeboardCount":4,"RatingCount":9}"#);
    get(&core, "/api/3/komens/messages/unread");
    server.route("GET /api/3/user", 200, r#"{"UserUID":"OTHER"}"#);
    let second = login(&core)["profile"]["id"].clone();
    let list = cmd(&core, json!({"cmd":"profiles"}));
    assert_eq!(list[0]["unread"], 6);
    assert!(list[1].get("unread").is_none());
    let before = server.requests().len();
    for opts in [json!({"pid":first}), json!(json!({"pid":first}).to_string()), json!({"pid":false})] {
        let r = cmd(&core, json!({"cmd":"call","method":"POST","path":"/api/3/komens/message","opts":opts}));
        assert_eq!(r["ok"], false);
        assert_eq!(r["authRequired"], false);
    }
    assert_eq!(cmd(&core, json!({"cmd":"peek","method":"GET","path":"/api/3/user","pid":first})), serde_json::Value::Null);
    assert!(cmd(&core, json!({"cmd":"peek","method":"GET","path":"/api/3/user","pid":second}))["body"].is_string());
    assert_eq!(server.requests().len(), before);
}

#[test]
fn theme_colors_are_stored() {
    let (_server, core, dir) = setup("theme");
    let colors = json!({"bg": "#000000", "surface": "#161B1D", "text": "#ffffff", "accent": "#00A2E2", "dark": true});
    assert_eq!(cmd(&core, json!({"cmd": "setThemeColors", "colors": colors.to_string()}))["ok"], true);
    let stored: serde_json::Value = serde_json::from_slice(&std::fs::read(dir.join("theme.json")).unwrap()).unwrap();
    assert_eq!(stored, colors);
    assert_eq!(core.theme_colors(), colors);
    assert_eq!(cmd(&core, json!({"cmd": "setThemeColors", "colors": "[1]"}))["ok"], false);
}
