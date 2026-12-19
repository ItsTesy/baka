#[path = "sync_util.rs"]
mod util;

use serde_json::{Value, json};
use util::*;

const MON: &str = "2026-10-05";

fn states(w: &Value) -> Vec<String> {
    w["rows"].as_array().unwrap().iter().map(|r| r["state"].as_str().unwrap().to_string()).collect()
}

fn subjects(w: &Value) -> Vec<String> {
    w["rows"].as_array().unwrap().iter().map(|r| r["subject"].as_str().unwrap().to_string()).collect()
}

fn current(w: &Value) -> Option<usize> {
    w["rows"].as_array().unwrap().iter().position(|r| r["now"] == true)
}

fn lessons(core: &baka_core::Core, now: &str) -> Value {
    cmd(core, json!({"cmd": "lessons", "now": now}))
}

fn lesson_lines(out: &Value) -> Vec<String> {
    let rows = out["rows"].as_array().unwrap();
    rows.iter().map(|r| format!("{} {}-{} {} {}", r["day"], r["start"], r["end"], r["abbrev"], r["changed"])).collect()
}

#[test]
fn a_whole_monday() {
    let (_server, core, _dir) = ready("widget-day", MON);
    let first = sync(&core, "2026-10-05T06:00:00");
    assert_eq!(first["widgetChanged"], true);

    let w = widget(&core, "2026-10-05T07:00:00");
    assert_eq!(w["title"], "po 5. 10.");
    assert_eq!(w["route"], "#/rozvrh?date=2026-10-05");
    assert_eq!(w["empty"], "");
    assert_eq!(w["refresh"], "obnovit");
    assert!(w["subtitle"].as_str().unwrap().starts_with("aktualizováno "), "{}", w["subtitle"]);
    assert_eq!(
        w["rows"][0],
        json!({"hour": "1", "hourId": 3, "atom": 0, "time": "08:00", "subject": "matematika", "room": "105", "state": "normal", "now": false,
               "label": "", "note": ""})
    );
    assert_eq!(subjects(&w), vec!["matematika", "český jazyk", "fyzika", "volno", "anglický jazyk", "dějepis"]);
    assert_eq!(states(&w), vec!["normal", "normal", "normal", "free", "normal", "normal"]);
    assert_eq!(w["rows"][3]["hour"], "4");
    assert_eq!(w["rows"][3]["time"], "10:45");
    assert_eq!(w["rows"][3]["room"], "");
    assert!(w["rows"][3].get("hourId").is_none());
    assert_eq!(w["nextChange"], 480);
    assert_eq!(current(&w), None);

    let w = widget(&core, "2026-10-05T08:10:00");
    assert_eq!(current(&w), Some(0));
    assert_eq!(states(&w)[0], "normal", "the current lesson keeps its own state");
    let w = widget(&core, "2026-10-05T08:47:00");
    assert_eq!(current(&w), None, "break between lessons");
    let w = widget(&core, "2026-10-05T11:00:00");
    assert_eq!(current(&w), None, "a free hour is never the current lesson");
    let w = widget(&core, "2026-10-05T13:19:00");
    assert_eq!(w["title"], "po 5. 10.");
    assert_eq!(current(&w), Some(5));

    let w = widget(&core, "2026-10-05T13:20:00");
    assert_eq!(w["title"], "út 6. 10.", "after the last lesson the next school day shows");
    assert_eq!(subjects(&w), vec!["fyzika", "matematika", "informatika", "informatika", "český jazyk"]);
    assert_eq!(current(&w), None);
}

#[test]
fn changes_on_the_day() {
    let (server, core, _dir) = ready("widget-changes", MON);
    let mut w = week(MON);
    let a = atom(&mut w, "2026-10-06", 3);
    a["TeacherId"] = json!("UT1");
    a["Change"] = change("Substitution", "Suplování: Ukázka Adam", "2026-10-06");
    remove(&mut w, "2026-10-06", 4, "Vyjmuto z rozvrhu (M, Vzorová Iva)");
    atom(&mut w, "2026-10-06", 6)["LessonRelease"] = json!("Released");
    add_atom(&mut w, "2026-10-06", 8, "D5", "UT4", "R1");
    atom(&mut w, "2026-10-06", 8)["Change"] = change("Added", "Přidáno do rozvrhu: D", "2026-10-06");
    atom(&mut w, "2026-10-06", 7)["PlannedClasification"] = json!({"Description": "Diktát"});
    serve_week(&server, &w);
    sync(&core, "2026-10-06T06:00:00");

    let out = widget(&core, "2026-10-06T08:10:00");
    assert_eq!(states(&out), vec!["changed", "cancelled", "normal", "free", "normal", "added"]);
    assert_eq!(current(&out), Some(0), "a changed lesson can be the current one");
    assert_eq!(subjects(&out), vec!["fyzika", "matematika", "informatika", "informatika", "český jazyk", "dějepis"]);
    assert_eq!((&out["rows"][0]["label"], &out["rows"][0]["note"]), (&json!(""), &json!("suplování: Ukázka Adam")));
    assert_eq!(out["rows"][1]["label"], "odpadá");
    assert_eq!(out["rows"][1]["note"], "", "the subject already says what was taken out");
    assert_eq!(out["rows"][1]["room"], "");
    assert_eq!(out["rows"][3]["note"], "uvolněn");
    assert_eq!(out["rows"][3]["room"], "", "a free row has no room");
    assert_eq!(out["rows"][4]["note"], "", "only changes get a detail line");
    assert_eq!(out["rows"][5]["note"], "nová hodina");

    let out = widget(&core, "2026-10-06T07:00:00");
    assert_eq!(current(&out), None);
    let out = widget(&core, "2026-10-06T08:52:00");
    assert_eq!(current(&out), None, "a cancelled lesson is never the current one");
}

#[test]
fn change_details_in_english() {
    let (server, core, _dir) = ready("widget-details", MON);
    let wed = "2026-10-07";
    let mut w = week(MON);
    let a = atom(&mut w, wed, 4);
    a["RoomId"] = json!("R2");
    a["Change"] = change("RoomChanged", "Změna místnosti: S12", wed);
    let mut canceled = change("Canceled", "", wed);
    canceled["TypeName"] = json!("Obecná absence třídy");
    atom(&mut w, wed, 5)["Change"] = canceled;
    remove(&mut w, wed, 6, "Přesun na 9.10., 3. hod (TV, Fiktivní Eva)");
    serve_week(&server, &w);
    sync(&core, "2026-10-07T06:00:00");
    set(&core, "language", json!("en"));

    let out = widget(&core, "2026-10-07T07:00:00");
    assert_eq!(out["title"], "wed 7 oct");
    assert_eq!(out["refresh"], "refresh");
    assert!(out["subtitle"].as_str().unwrap().starts_with("updated "), "{}", out["subtitle"]);
    assert_eq!(
        out["rows"],
        json!([
            {"hour": "2", "hourId": 4, "atom": 0, "time": "08:50", "subject": "anglický jazyk", "room": "S12", "state": "changed", "now": false,
             "label": "", "note": "room changed to S12"},
            {"hour": "3", "hourId": 5, "atom": 1, "time": "09:50", "subject": "matematika", "room": "105", "state": "cancelled", "now": false,
             "label": "cancelled", "note": "obecná absence třídy"},
            {"hour": "4", "hourId": 6, "atom": 2, "time": "10:45", "subject": "tělesná výchova", "room": "", "state": "cancelled", "now": false,
             "label": "cancelled", "note": "přesun na 9.10., 3. hod (TV, Fiktivní Eva)"},
            {"hour": "5", "hourId": 7, "atom": 3, "time": "11:40", "subject": "tělesná výchova", "room": "TEL", "state": "normal", "now": false,
             "label": "", "note": ""},
        ])
    );
    let out = widget(&core, "2026-10-07T08:55:00");
    assert_eq!(current(&out), Some(0));
    assert_eq!(out["rows"][0]["note"], "room changed to S12", "the current lesson keeps its detail line");
}

#[test]
fn cancelled_last_lessons_end_the_day_early() {
    let (server, core, _dir) = ready("widget-early", MON);
    let mut w = week(MON);
    atom(&mut w, MON, 8)["Change"] = change("Canceled", "Exkurze", MON);
    serve_week(&server, &w);
    sync(&core, "2026-10-05T06:00:00");
    assert_eq!(widget(&core, "2026-10-05T12:20:00")["title"], "po 5. 10.");
    assert_eq!(widget(&core, "2026-10-05T12:30:00")["title"], "út 6. 10.");
}

#[test]
fn friday_afternoon_and_weekend_show_monday() {
    let (_server, core, _dir) = ready("widget-weekend", "2026-10-09");
    sync(&core, "2026-10-09T06:00:00");
    assert_eq!(widget(&core, "2026-10-09T10:00:00")["title"], "pá 9. 10.");
    let w = widget(&core, "2026-10-09T10:35:00");
    assert_eq!(w["title"], "po 12. 10.");
    assert_eq!(w["route"], "#/rozvrh?date=2026-10-12");
    assert_eq!(widget(&core, "2026-10-10T09:00:00")["title"], "po 12. 10.");
    assert_eq!(widget(&core, "2026-10-11T21:00:00")["title"], "po 12. 10.");
}

#[test]
fn free_days_are_skipped() {
    let (server, core, _dir) = ready("widget-holiday", MON);
    let mut w = week(MON);
    let d = day(&mut w, MON);
    d["DayType"] = json!("DirectorDay");
    d["Atoms"] = json!([]);
    serve_week(&server, &w);
    sync(&core, "2026-10-05T06:00:00");
    assert_eq!(widget(&core, "2026-10-05T07:00:00")["title"], "út 6. 10.");
}

#[test]
fn pinned_widget_never_switches_or_falls_back_to_another_account() {
    let (server, core, _dir) = ready("widget-pinned", MON);
    sync(&core, "2026-10-05T06:00:00");
    let id = core.active_profile_id().unwrap();
    let mut other: Value = serde_json::from_str(&data("user_student.json")).unwrap();
    other["UserUID"] = json!("widget-second");
    server.route("GET /api/3/user", 200, &other.to_string());
    login(&core);
    let active = core.active_profile_id().unwrap();
    assert_ne!(id, active);
    let now = "2026-10-05T08:18:00";
    assert!(widget(&core, now)["rows"].as_array().unwrap().is_empty());
    let request = json!({"cmd":"widget", "pid":id, "now":now});
    let pinned = cmd(&core, request.clone());
    assert_eq!(pinned["pid"], id);
    assert_eq!(current(&pinned), Some(0));
    assert_eq!(core.active_profile_id().unwrap(), active);
    cmd(&core, json!({"cmd":"removeProfile","pid":id}));
    sync(&core, now);
    assert_eq!(current(&widget(&core, now)), Some(0));
    let missing = cmd(&core, request);
    assert_eq!(missing["missingProfile"], true);
    assert_eq!(missing["rows"], json!([]));
}

#[test]
fn temporary_login_does_not_replace_the_launcher_profile() {
    let (_server, core, _dir) = ready("widget-guest", MON);
    sync(&core, "2026-10-05T06:00:00");
    let id = core.active_profile_id().unwrap();
    let result = cmd(&core, json!({"cmd":"login","url":BASE,"username":USERNAME,"password":PASSWORD,"oneTime":true}));
    assert_eq!(result["ok"], true);
    let guest = core.active_profile_id().unwrap();
    assert_ne!(guest, id);
    let now = "2026-10-05T08:18:00";
    assert_eq!(widget(&core, now)["pid"], id);
    assert_eq!(lessons(&core, now)["rows"][0]["room"], "105");
    assert_eq!(cmd(&core, json!({"cmd":"widget","now":now,"pid":guest}))["missingProfile"], true);
}

#[test]
fn widget_preserves_atom_identity_when_sorted() {
    let (server, core, _dir) = ready("widget-overlap", MON);
    let mut w = week(MON);
    add_atom(&mut w, MON, 3, "D5", "UT4", "R2");
    day(&mut w, MON)["Atoms"][5]["Start"] = json!(475);
    w["Hours"].as_array_mut().unwrap().reverse();
    serve_week(&server, &w);
    sync(&core, "2026-10-05T06:00:00");
    let rows = &widget(&core, "2026-10-05T07:56:00")["rows"];
    assert_eq!(rows[0]["atom"], 5);
    assert_eq!(rows[0]["hourId"], 3);
    assert_eq!(rows[0]["now"], true);
    assert_eq!(rows[1]["atom"], 0);
    assert_eq!(rows[1]["hourId"], 3);
    assert_eq!(rows[1]["now"], false);
}

#[test]
fn nicknames() {
    let (_server, core, _dir) = ready("widget-nick", MON);
    set(&core, "subjects", json!({"M1": {"nick": "Mat"}}));
    sync(&core, "2026-10-05T06:00:00");
    let w = widget(&core, "2026-10-05T07:00:00");
    assert_eq!(w["rows"][0]["subject"], "mat");
}

#[test]
fn empty_states() {
    let (server, core, _dir) = setup("widget-empty");
    set(&core, "language", json!("cs"));
    let w = widget(&core, "2026-10-05T07:00:00");
    assert_eq!(w["rows"], json!([]));
    assert_eq!(w["empty"], "nejste přihlášeni");
    assert_eq!(w["title"], "po 5. 10.");
    assert_eq!(w["refresh"], "obnovit");

    login(&core);
    let w = widget(&core, "2026-10-05T07:00:00");
    assert_eq!(w["empty"], "rozvrh zatím není stažený");
    assert_eq!(w["route"], "#/rozvrh");

    serve_weeks(&server, &[MON]);
    let mut holidays = week("2026-10-12");
    for d in holidays["Days"].as_array_mut().unwrap() {
        d["DayType"] = json!("Holiday");
        d["Atoms"] = json!([]);
    }
    serve_week(&server, &holidays);
    serve_rest(&server, "2026-10-09");
    sync(&core, "2026-10-09T06:00:00");
    let w = widget(&core, "2026-10-09T18:00:00");
    assert_eq!(w["rows"], json!([]));
    assert_eq!(w["empty"], "dnes nemáte vyučování");
    assert_eq!(w["title"], "pá 9. 10.");
    assert!(w["subtitle"].as_str().unwrap().starts_with("aktualizováno "));

    set(&core, "language", json!("en"));
    let w = widget(&core, "2026-10-09T18:00:00");
    assert_eq!(w["empty"], "no lessons today");
    assert_eq!(w["title"], "fri 9 oct");
}

#[test]
fn offline_subtitle_after_a_failed_sync() {
    let (server, core, _dir) = ready("widget-offline", MON);
    sync(&core, "2026-10-05T06:00:00");
    server.state().down = true;
    let out = sync(&core, "2026-10-05T07:00:00");
    assert_eq!(out["ok"], false);
    let w = widget(&core, "2026-10-05T07:00:00");
    assert!(w["subtitle"].as_str().unwrap().starts_with("offline, data z "), "{}", w["subtitle"]);
    assert_eq!(w["rows"].as_array().unwrap().len(), 6, "cached rows still show");
    server.state().down = false;
    sync(&core, "2026-10-05T07:10:00");
    let w = widget(&core, "2026-10-05T07:10:00");
    assert!(w["subtitle"].as_str().unwrap().starts_with("aktualizováno "));
}

#[test]
fn other_languages() {
    let (_server, core, _dir) = ready("widget-lang", MON);
    sync(&core, "2026-10-05T06:00:00");
    for (lang, title, prefix, free) in [
        ("en", "mon 5 oct", "updated ", "free"),
        ("uk", "пн 5.10", "оновлено ", "вільно"),
        ("vi", "thứ 2 5/10", "đã cập nhật ", "nghỉ"),
    ] {
        set(&core, "language", json!(lang));
        let w = widget(&core, "2026-10-05T07:00:00");
        assert_eq!(w["title"], title);
        assert!(w["subtitle"].as_str().unwrap().starts_with(prefix), "{lang}: {}", w["subtitle"]);
        assert_eq!(w["rows"][3]["subject"], free);
    }
}

#[test]
fn lessons_for_today_and_tomorrow() {
    let (server, core, _dir) = ready("lessons-days", MON);
    let mut w = week(MON);
    let a = atom(&mut w, "2026-10-06", 3);
    a["TeacherId"] = json!("UT1");
    a["Change"] = change("Substitution", "Suplování: Ukázka Adam", "2026-10-06");
    remove(&mut w, "2026-10-06", 4, "Vyjmuto z rozvrhu (M, Vzorová Iva)");
    atom(&mut w, "2026-10-06", 6)["LessonRelease"] = json!("Released");
    atom(&mut w, "2026-10-06", 7)["Change"] = change("Canceled", "Exkurze", "2026-10-06");
    add_atom(&mut w, "2026-10-06", 8, "X9", "UT4", "R1");
    let mut added = change("Added", "Přidáno do rozvrhu: SEM", "2026-10-06");
    added["ChangeSubject"] = json!({"Id": "X9", "Abbrev": "SEM", "Name": "Seminář"});
    atom(&mut w, "2026-10-06", 8)["Change"] = added;
    serve_week(&server, &w);
    set(&core, "subjects", json!({"M1": {"nick": "Mat"}}));
    sync(&core, "2026-10-05T06:00:00");

    let before = server.requests().len();
    let out = lessons(&core, "2026-10-05T14:00:00");
    assert_eq!(server.requests().len(), before, "cache only");
    assert!(out["synced"].as_i64().unwrap_or(0) > 0, "synced comes from the cache entry");
    assert_eq!(
        out["rows"][0],
        json!({"day": "today", "start": "08:00", "end": "08:45", "subject": "Mat", "abbrev": "Mat", "room": "105", "changed": false})
    );
    assert_eq!(
        lesson_lines(&out),
        vec![
            r#""today" "08:00"-"08:45" "Mat" false"#,
            r#""today" "08:50"-"09:35" "ČJ" false"#,
            r#""today" "09:50"-"10:35" "F" false"#,
            r#""today" "11:40"-"12:25" "AJ" false"#,
            r#""today" "12:35"-"13:20" "D" false"#,
            r#""tomorrow" "08:00"-"08:45" "F" true"#,
            r#""tomorrow" "09:50"-"10:35" "IT" false"#,
            r#""tomorrow" "12:35"-"13:20" "SEM" true"#,
        ]
    );
    assert_eq!(out["rows"][1]["subject"], "Český jazyk");
    assert_eq!(out["rows"][5]["room"], "204");
    assert_eq!(out["rows"][6]["subject"], "Informatika");
    assert_eq!(out["rows"][7]["subject"], "Seminář");
}

#[test]
fn lessons_use_the_calendar_tomorrow() {
    let (server, core, _dir) = ready("lessons-calendar", "2026-10-09");
    let mut next = week("2026-10-12");
    day(&mut next, "2026-10-13")["DayType"] = json!("Holiday");
    serve_week(&server, &next);
    sync(&core, "2026-10-09T06:00:00");

    let fri = lessons(&core, "2026-10-09T18:00:00");
    assert_eq!(
        lesson_lines(&fri),
        vec![
            r#""today" "08:00"-"08:45" "IT" false"#,
            r#""today" "08:50"-"09:35" "M" false"#,
            r#""today" "09:50"-"10:35" "ČJ" false"#,
        ],
        "saturday has no lessons"
    );
    let sun = lessons(&core, "2026-10-11T21:00:00");
    let days: Vec<&str> = sun["rows"].as_array().unwrap().iter().map(|r| r["day"].as_str().unwrap()).collect();
    assert_eq!(days, vec!["tomorrow"; 5], "monday from the next week");
    let mon = lessons(&core, "2026-10-12T21:00:00");
    let days: Vec<&str> = mon["rows"].as_array().unwrap().iter().map(|r| r["day"].as_str().unwrap()).collect();
    assert_eq!(days, vec!["today"; 5], "a holiday drops its lessons");
}

#[test]
fn lessons_fall_back_to_the_hour_clock() {
    let (server, core, _dir) = ready("lessons-clock", MON);
    let mut w = week(MON);
    for h in w["Hours"].as_array_mut().unwrap() {
        h["Start"] = Value::Null;
        h.as_object_mut().unwrap().remove("Duration");
    }
    for a in day(&mut w, MON)["Atoms"].as_array_mut().unwrap() {
        a["Start"] = json!(0);
        a.as_object_mut().unwrap().remove("Duration");
    }
    serve_week(&server, &w);
    sync(&core, "2026-10-05T06:00:00");

    let active = widget(&core, "2026-10-05T08:10:00");
    assert_eq!(active["rows"][0]["time"], "08:00");
    assert_eq!(current(&active), Some(0));
    assert_eq!(active["nextChange"], 525);
    let out = lessons(&core, "2026-10-05T07:00:00");
    assert_eq!(
        lesson_lines(&out)[..5],
        [
            r#""today" "08:00"-"08:45" "M" false"#,
            r#""today" "08:50"-"09:35" "ČJ" false"#,
            r#""today" "09:50"-"10:35" "F" false"#,
            r#""today" "11:40"-"12:25" "AJ" false"#,
            r#""today" "12:35"-"13:20" "D" false"#,
        ]
    );
}

#[test]
fn lessons_are_empty_before_login_and_sync() {
    let (server, core, _dir) = setup("lessons-empty");
    assert_eq!(lessons(&core, "2026-10-05T07:00:00"), json!({"rows": [], "synced": 0}));
    login(&core);
    serve_weeks(&server, &[MON]);
    let before = server.requests().len();
    assert_eq!(lessons(&core, "2026-10-05T07:00:00"), json!({"rows": [], "synced": 0}));
    assert_eq!(server.requests().len(), before, "nothing is fetched");
}
