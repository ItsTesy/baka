#![allow(dead_code)]

#[path = "common/mod.rs"]
mod common;

use std::path::{Path, PathBuf};
use std::sync::Arc;

pub use common::*;

use baka_core::{Core, canon};
use serde_json::{Value, json};

pub fn sync_data(name: &str) -> Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/data/sync").join(name);
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

/// the template week moved to the week starting at monday
pub fn week(monday: &str) -> Value {
    let mut w = sync_data("week.json");
    for (i, day) in w["Days"].as_array_mut().unwrap().iter_mut().enumerate() {
        let date = canon::add_days(monday, i as i64).unwrap();
        day["Date"] = json!(format!("{date}T00:00:00+02:00"));
    }
    w
}

pub fn day<'a>(w: &'a mut Value, date: &str) -> &'a mut Value {
    w["Days"].as_array_mut().unwrap().iter_mut().find(|d| d["Date"].as_str().unwrap().starts_with(date)).unwrap()
}

pub fn atom<'a>(w: &'a mut Value, date: &str, hour_id: i64) -> &'a mut Value {
    day(w, date)["Atoms"].as_array_mut().unwrap().iter_mut().find(|a| a["HourId"] == hour_id).unwrap()
}

pub fn change(kind: &str, desc: &str, date: &str) -> Value {
    json!({
        "ChangeSubject": null,
        "Day": format!("{date}T00:00:00+02:00"),
        "Hours": "1. hod",
        "ChangeType": kind,
        "ChangeDisplayType": "OriginalTeacher",
        "Description": desc,
        "Time": "8:00 - 8:45",
        "TypeAbbrev": null,
        "TypeName": null,
        "AtomType": "Hour",
        "ChangeLessonInfo": null,
        "BeginTime": null,
        "EndTime": null,
        "Start": 480,
        "Duration": 45
    })
}

/// turns the lesson into the shape bakalari uses for a lesson taken out of the timetable
pub fn remove(w: &mut Value, date: &str, hour_id: i64, desc: &str) {
    let a = atom(w, date, hour_id);
    for key in ["SubjectId", "TeacherId", "RoomId"] {
        a[key] = Value::Null;
    }
    a["GroupIds"] = json!([]);
    a["CycleIds"] = json!([]);
    a["Change"] = change("Removed", desc, date);
}

pub fn add_atom(w: &mut Value, date: &str, hour_id: i64, subject: &str, teacher: &str, room: &str) {
    let start = w["Hours"].as_array().unwrap().iter().find(|h| h["Id"] == hour_id).unwrap()["Start"].clone();
    let mut a = w["Days"][0]["Atoms"][0].clone();
    a["HourId"] = json!(hour_id);
    a["Start"] = start;
    a["SubjectId"] = json!(subject);
    a["TeacherId"] = json!(teacher);
    a["RoomId"] = json!(room);
    a["Change"] = Value::Null;
    day(w, date)["Atoms"].as_array_mut().unwrap().push(a);
}

pub fn serve_week(server: &Arc<FakeServer>, w: &Value) {
    let first = w["Days"][0]["Date"].as_str().unwrap();
    let monday = canon::monday_of(first).unwrap();
    server.route(&format!("GET {}", canon::timetable_actual(&monday)), 200, &w.to_string());
}

pub fn serve_weeks(server: &Arc<FakeServer>, mondays: &[&str]) {
    for m in mondays {
        serve_week(server, &week(m));
    }
}

pub fn serve_rest(server: &Arc<FakeServer>, today: &str) {
    let json = |n: &str| sync_data(n).to_string();
    server.route("GET /api/3/marks", 200, &json("marks.json"));
    server.route("POST /api/3/komens/messages/received", 200, &json("komens_received.json"));
    server.route("POST /api/3/komens/messages/noticeboard", 200, &json("komens_noticeboard.json"));
    server.route(&format!("GET {}", canon::homeworks(today)), 200, &json("homeworks.json"));
    server.route("GET /api/3/events", 200, &json("events.json"));
    server.route("GET /api/3/events/my", 200, &json("events_my.json"));
}

pub fn ready(name: &str, today: &str) -> (Arc<FakeServer>, Core, PathBuf) {
    let (server, core, dir) = setup(name);
    login(&core);
    // the fixtures assert the czech strings
    set(&core, "language", json!("cs"));
    let monday = canon::monday_of(today).unwrap();
    let next = canon::add_days(&monday, 7).unwrap();
    serve_weeks(&server, &[&monday, &next]);
    serve_rest(&server, today);
    (server, core, dir)
}

pub fn sync(core: &Core, now: &str) -> Value {
    let out = cmd(core, json!({"cmd": "sync", "now": now}));
    assert!(out["notifications"].is_array(), "{out}");
    out
}

pub fn widget(core: &Core, now: &str) -> Value {
    cmd(core, json!({"cmd": "widget", "now": now}))
}

pub fn set(core: &Core, key: &str, value: Value) {
    let out = core.handle(&json!({"cmd": "setSetting", "key": key, "value": value}).to_string());
    assert!(!out.contains("\"ok\":false"), "setSetting {key}: {out}");
}

pub fn of_channel(out: &Value, channel: &str) -> Vec<Value> {
    out["notifications"].as_array().unwrap().iter().filter(|n| n["channel"] == channel).cloned().collect()
}

pub fn lines(n: &Value) -> Vec<String> {
    n["text"].as_str().unwrap().lines().map(String::from).collect()
}
