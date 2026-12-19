#[path = "sync_util.rs"]
mod util;

use serde_json::{Value, json};
use util::*;

const MON: &str = "2026-10-05";
const NEXT: &str = "2026-10-12";

fn changed_week() -> Value {
    let mut w = week(MON);
    let a = atom(&mut w, "2026-10-06", 3);
    a["TeacherId"] = json!("UT1");
    a["Change"] = change("Substitution", "Suplování: Ukázka Adam", "2026-10-06");
    remove(&mut w, "2026-10-06", 4, "Vyjmuto z rozvrhu (M, Vzorová Iva)");
    atom(&mut w, "2026-10-06", 7)["Change"] = change("NoChange", "Změna tématu", "2026-10-06");
    let a = atom(&mut w, "2026-10-07", 5);
    a["RoomId"] = json!("R2");
    a["Change"] = change("RoomChanged", "Změna místnosti: S12", "2026-10-07");
    let mut canceled = change("Canceled", "Obecná absence třídy", "2026-10-07");
    canceled["TypeAbbrev"] = json!("Absc");
    canceled["TypeName"] = json!("Obecná absence třídy");
    atom(&mut w, "2026-10-07", 6)["Change"] = canceled;
    add_atom(&mut w, "2026-10-08", 7, "D5", "UT4", "R1");
    atom(&mut w, "2026-10-08", 7)["Change"] = change("Added", "Přidáno do rozvrhu: D", "2026-10-08");
    atom(&mut w, "2026-10-08", 3)["Change"] = change("Absence", "Absence učitele", "2026-10-08");
    atom(&mut w, "2026-10-08", 6)["LessonRelease"] = json!("Released");
    let fri = day(&mut w, "2026-10-09");
    fri["DayType"] = json!("DirectorDay");
    fri["Atoms"] = json!([]);
    w
}

#[test]
fn filtering_one_of_two_changes_keeps_both_baselines() {
    let (server, core, _dir) = ready("sync-filter-timetable", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "mod.betterNotifications", json!(true));
    set(&core, &format!("pluginData.betterNotifications.{pid}"), json!({"timetable":{"muted":["M1"]}}));
    set(&core, "mod.notificationRules", json!(true));
    set(&core, &format!("pluginData.notificationRules.{pid}"), json!([
        {"feed":"timetable", "subject":"M1", "preset":"silent"},
        {"feed":"timetable", "subject":"F2", "teacher":"UT1", "preset":"double"}
    ]));
    sync(&core, "2026-10-05T07:00");
    let mut w = week(MON);
    remove(&mut w, "2026-10-06", 4, "Vyjmuto z rozvrhu (M, Teacher)");
    let mut other = atom(&mut w, "2026-10-06", 3).clone();
    other["HourId"] = json!(4);
    other["Change"] = change("Canceled", "", "2026-10-06");
    day(&mut w, "2026-10-06")["Atoms"].as_array_mut().unwrap().push(other);
    serve_week(&server, &w);
    let out = sync(&core, "2026-10-05T08:00");
    assert_eq!(lines(&of_channel(&out, "timetable")[0]), vec!["Út 6. 10. 2. hod: Fyzika odpadá"]);
    assert_eq!(of_channel(&out, "timetable")[0]["preset"], "double");
    set(&core, "mod.betterNotifications", json!(false));
    assert_eq!(sync(&core, "2026-10-05T08:10")["notifications"], json!([]));
    set(&core, "mod.betterNotifications", json!(true));
    serve_week(&server, &week(MON));
    let out = sync(&core, "2026-10-05T08:20");
    assert_eq!(lines(&of_channel(&out, "timetable")[0]), vec!["Út 6. 10. 2. hod: zrušená změna (bylo: Fyzika odpadá)"]);
    assert_eq!(of_channel(&out, "timetable")[0]["preset"], "double");
}

#[test]
fn evening_briefing_needs_permission_and_fresh_tomorrow_data_once_per_date() {
    let (server, core, _dir) = ready("sync-briefing", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "notify", json!({"timetable":false, "marks":false, "komens":false, "homework":false}));
    set(&core, "mod.tomorrowBriefing", json!(true));
    set(&core, &format!("pluginData.briefing.{pid}"), json!({"hour":19}));
    serve_week(&server, &changed_week());
    sync(&core, "2026-10-05T18:59");
    cmd(&core, json!({"cmd":"sync", "now":"2026-10-05T19:00", "briefingAllowed":false}));
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-05"), 0);
    let hw = "GET /api/3/homeworks?from=2026-06-30&to=2027-09-01";
    server.route(hw, 200, "{}");
    assert_eq!(sync(&core, "2026-10-05T19:01")["notifications"], json!([]));
    server.route(hw, 200, &sync_data("homeworks.json").to_string());
    let out = sync(&core, "2026-10-05T19:10");
    let note = &of_channel(&out, "tomorrowBriefing")[0];
    assert_eq!(note["profile"], pid);
    assert_eq!(note["route"], "#/mods/tomorrowBriefing");
    assert_eq!(note["title"], "Zítra: Út 6. 10.");
    let body = note["text"].as_str().unwrap();
    assert!(body.contains("Úkoly k odevzdání: 1 (Matematika)"));
    assert!(body.contains("08:00 suplování: Fyzika"));
    assert!(body.contains("08:50 Matematika odpadá"));
    assert_eq!(sync(&core, "2026-10-05T21:59")["notifications"], json!([]));
    set(&core, "mod.safeMode", json!(true));
    assert_eq!(sync(&core, "2026-10-06T19:00")["notifications"], json!([]));
    set(&core, "mod.safeMode", json!(false));
    set(&core, "notify", json!({"quiet":true, "quietFrom":"19:00"}));
    assert_eq!(sync(&core, "2026-10-06T19:10")["notifications"], json!([]));
    set(&core, "notify", json!({"quiet":false}));
    let out = sync(&core, "2026-10-09T19:00");
    assert!(of_channel(&out, "tomorrowBriefing")[0]["text"].as_str().unwrap().contains("Zítřek v rozvrhu není."));
    let out = sync(&core, "2026-10-11T19:00");
    assert_eq!(of_channel(&out, "tomorrowBriefing")[0]["title"], "Zítra: Po 12. 10.");
}

#[test]
fn first_sync_silent() {
    let (server, core, dir) = ready("sync-baseline", MON);
    serve_week(&server, &changed_week());
    let out = sync(&core, "2026-10-05T07:00:00");
    assert_eq!(out["ok"], true, "{out}");
    assert_eq!(out["notifications"], json!([]), "{out}");
    let pid = core.active_profile_id().unwrap();
    assert!(dir.join("sync").join(format!("{pid}.json")).exists());
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-05"), 1);
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-12"), 1);
    assert_eq!(server.count("GET", "/api/3/homeworks?from=2026-06-30&to=2027-09-01"), 1);
    assert_eq!(server.count("GET", "/api/3/events"), 0, "events are off by default");
    let again = sync(&core, "2026-10-05T07:30:00");
    assert_eq!(again["notifications"], json!([]));
}

#[test]
fn grouped_changes() {
    let (server, core, _dir) = ready("sync-kinds", MON);
    sync(&core, "2026-10-05T07:00:00");
    serve_week(&server, &changed_week());
    let mut next = week(NEXT);
    let mon = day(&mut next, "2026-10-12");
    mon["DayType"] = json!("Holiday");
    mon["DayDescription"] = json!("Podzimní prázdniny");
    mon["Atoms"] = json!([]);
    serve_week(&server, &next);

    let out = sync(&core, "2026-10-05T07:10:00");
    let tt = of_channel(&out, "timetable");
    assert_eq!(tt.len(), 1, "{out}");
    assert_eq!(out["notifications"].as_array().unwrap().len(), 1);
    let n = &tt[0];
    assert_eq!(n["title"], "Změny rozvrhu");
    assert_eq!(n["route"], "#/rozvrh?date=2026-10-06");
    assert!(n["id"].as_str().unwrap().starts_with("timetable-"));
    assert_eq!(
        lines(n),
        vec![
            "Út 6. 10. 1. hod: suplování: Fyzika (Uká, 204)",
            "Út 6. 10. 2. hod: Matematika odpadá",
            "Út 6. 10. 5. hod: Český jazyk: Změna tématu",
            "St 7. 10. 3. hod: Matematika: změna místnosti na S12",
            "St 7. 10. 4. hod: Tělesná výchova odpadá (Obecná absence třídy)",
            "Čt 8. 10. 1. hod: Český jazyk: absence (Absence učitele)",
            "Čt 8. 10. 4. hod: Fyzika: uvolnění z hodiny",
            "Čt 8. 10. 5. hod: nová hodina: Dějepis (Mod, 105)",
            "Pá 9. 10.: ředitelské volno",
            "Po 12. 10.: prázdniny (Podzimní prázdniny)",
        ]
    );
    let quiet = sync(&core, "2026-10-05T07:40:00");
    assert_eq!(quiet["notifications"], json!([]), "unchanged data must stay quiet");
}

#[test]
fn modified_and_reverted_changes() {
    let (server, core, _dir) = ready("sync-modrev", MON);
    let mut w = week(MON);
    let a = atom(&mut w, "2026-10-06", 3);
    a["TeacherId"] = json!("UT1");
    a["Change"] = change("Substitution", "Suplování: Ukázka Adam", "2026-10-06");
    remove(&mut w, "2026-10-07", 5, "Přesun na 8.10., 6. hod (M, Vzorová Iva)");
    serve_week(&server, &w);
    sync(&core, "2026-10-05T07:00:00");

    let a = atom(&mut w, "2026-10-06", 3);
    a["TeacherId"] = json!("UT2");
    a["Change"] = change("Substitution", "Suplování: Fiktivní Eva", "2026-10-06");
    serve_week(&server, &w);
    let out = sync(&core, "2026-10-05T07:10:00");
    let n = &of_channel(&out, "timetable")[0];
    assert_eq!(n["title"], "Změna rozvrhu");
    assert_eq!(lines(n), vec!["Út 6. 10. 1. hod: suplování: Fyzika (Fik, 204)"]);

    serve_week(&server, &week(MON));
    let out = sync(&core, "2026-10-05T07:20:00");
    let n = &of_channel(&out, "timetable")[0];
    assert_eq!(n["title"], "Změny rozvrhu");
    assert_eq!(
        lines(n),
        vec![
            "Út 6. 10. 1. hod: zrušená změna (bylo: suplování: Fyzika (Fik, 204))",
            "St 7. 10. 3. hod: zrušená změna (bylo: Matematika odpadá (Přesun na 8.10., 6. hod (M, Vzorová Iva)))",
        ]
    );
    let quiet = sync(&core, "2026-10-05T07:30:00");
    assert_eq!(quiet["notifications"], json!([]));
}

#[test]
fn past_dates_are_ignored() {
    let (server, core, _dir) = ready("sync-past", "2026-10-07");
    sync(&core, "2026-10-07T07:00:00");
    let mut w = week(MON);
    atom(&mut w, "2026-10-05", 3)["Change"] = change("Canceled", "Obecná absence třídy", "2026-10-05");
    atom(&mut w, "2026-10-06", 4)["Change"] = change("Canceled", "Obecná absence třídy", "2026-10-06");
    atom(&mut w, "2026-10-07", 4)["Change"] = change("Canceled", "Obecná absence třídy", "2026-10-07");
    serve_week(&server, &w);
    let out = sync(&core, "2026-10-07T07:10:00");
    let n = &of_channel(&out, "timetable")[0];
    assert_eq!(lines(n), vec!["St 7. 10. 2. hod: Anglický jazyk odpadá (Obecná absence třídy)"]);

    // past changes are dropped not reported as reverted
    serve_week(&server, &week(MON));
    let out = sync(&core, "2026-10-08T07:00:00");
    assert_eq!(out["notifications"], json!([]), "{out}");
}

#[test]
fn week_rollover_keeps_known_changes_quiet() {
    let (server, core, _dir) = ready("sync-rollover", "2026-10-09");
    let mut next = week(NEXT);
    let a = atom(&mut next, "2026-10-13", 3);
    a["TeacherId"] = json!("UT1");
    a["Change"] = change("Substitution", "Suplování: Ukázka Adam", "2026-10-13");
    serve_week(&server, &next);
    sync(&core, "2026-10-09T15:00:00");

    let mut after = week("2026-10-19");
    atom(&mut after, "2026-10-20", 4)["Change"] = change("Canceled", "Exkurze", "2026-10-20");
    serve_week(&server, &after);
    serve_rest(&server, "2026-10-12");
    let out = sync(&core, "2026-10-12T06:30:00");
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-19"), 1);
    let tt = of_channel(&out, "timetable");
    assert_eq!(tt.len(), 1, "{out}");
    assert_eq!(lines(&tt[0]), vec!["Út 20. 10. 2. hod: Matematika odpadá (Exkurze)"]);
}

#[test]
fn muted_timetable_keeps_baseline() {
    let (server, core, _dir) = ready("sync-muted", MON);
    sync(&core, "2026-10-05T07:00:00");
    set(&core, "notify", json!({"timetable": false}));
    serve_week(&server, &changed_week());
    let out = sync(&core, "2026-10-05T07:10:00");
    assert!(of_channel(&out, "timetable").is_empty(), "{out}");
    set(&core, "notify", json!({"timetable": true}));
    let out = sync(&core, "2026-10-05T07:20:00");
    assert!(of_channel(&out, "timetable").is_empty(), "changes seen while muted are not replayed: {out}");
}

#[test]
fn muting_stops_polls_but_manual_and_widget_requests_refresh_the_cache() {
    let (server, core, _dir) = ready("sync-off", MON);
    set(&core, "notify", json!({"timetable": false, "marks": false, "komens": false, "homework": false, "events": false}));
    let out = sync(&core, "2026-10-05T07:00:00");
    assert_eq!(out["ok"], true);
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-05"), 0);

    let request = json!({"cmd":"sync", "manual":true, "now":"2026-10-05T07:01:00"});
    let out = cmd(&core, request.clone());
    assert_eq!(out["ok"], true);
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-05"), 1);
    assert_eq!(server.count("GET", "/api/3/marks"), 1);
    assert_eq!(server.count("GET", "/api/3/komens/messages/unread"), 1);
    serve_week(&server, &changed_week());
    let out = cmd(&core, request);
    assert_eq!(out["notifications"], json!([]));
    assert_eq!(server.count("GET", "/api/3/timetable/actual?date=2026-10-05"), 2);
    let pid = core.active_profile_id().unwrap();
    let cached = core.cache_read(&pid, "GET", "/api/3/timetable/actual?date=2026-10-05", "").unwrap();
    assert!(cached.body.contains("Substitution"));
}

#[test]
fn classification_only_once_for_an_upcoming_non_cancelled_lesson() {
    let (server, core, _dir) = ready("sync-classification", MON);
    set(&core, "notify", json!({"classification":true, "timetable":false}));
    let mut w = week(MON);
    for hour in [3, 4, 5] {
        atom(&mut w, "2026-10-06", hour)["PlannedClasification"] = json!({"Description":"Test"});
    }
    remove(&mut w, "2026-10-06", 4, "");
    atom(&mut w, "2026-10-06", 5)["LessonRelease"] = json!("Released");
    serve_week(&server, &w);
    assert_eq!(sync(&core, "2026-10-05T07:59:00")["notifications"], json!([]));
    let out = sync(&core, "2026-10-05T10:00:00");
    let n = &of_channel(&out, "classification")[0];
    assert_eq!(n["route"], "#/rozvrh?date=2026-10-06&view=day");
    assert_eq!(lines(n), vec!["Fyzika, Út 6. 10. 08:00: Test"]);
    assert_eq!(sync(&core, "2026-10-06T07:40:00")["notifications"], json!([]));
}

#[test]
fn english_texts() {
    let (server, core, _dir) = ready("sync-en", MON);
    set(&core, "language", json!("en"));
    sync(&core, "2026-10-05T07:00:00");
    let mut w = week(MON);
    remove(&mut w, "2026-10-06", 4, "Vyjmuto z rozvrhu (M, Vzorová Iva)");
    serve_week(&server, &w);
    let out = sync(&core, "2026-10-05T07:10:00");
    let n = &of_channel(&out, "timetable")[0];
    assert_eq!(n["title"], "Timetable change");
    assert_eq!(lines(n), vec!["Tue 6 Oct lesson 2: Matematika is cancelled"]);
}

#[test]
fn nicknames_show_up_in_notifications() {
    let (server, core, _dir) = ready("sync-nick", MON);
    set(&core, "subjects", json!({"F2": {"nick": "Fyza", "color": "#ff0000"}}));
    sync(&core, "2026-10-05T07:00:00");
    let mut w = week(MON);
    atom(&mut w, "2026-10-06", 3)["Change"] = change("Canceled", "", "2026-10-06");
    serve_week(&server, &w);
    let out = sync(&core, "2026-10-05T07:10:00");
    assert_eq!(lines(&of_channel(&out, "timetable")[0]), vec!["Út 6. 10. 1. hod: Fyza odpadá"]);
}

#[test]
fn long_runs_are_capped() {
    let (server, core, _dir) = ready("sync-cap", MON);
    sync(&core, "2026-10-05T07:00:00");
    let mut w = week(MON);
    for d in ["2026-10-05", "2026-10-06", "2026-10-07", "2026-10-08", "2026-10-09"] {
        for a in day(&mut w, d)["Atoms"].as_array_mut().unwrap() {
            a["Change"] = change("Canceled", "Obecná absence třídy", d);
        }
    }
    serve_week(&server, &w);
    let out = sync(&core, "2026-10-05T07:10:00");
    let l = lines(&of_channel(&out, "timetable")[0]);
    assert_eq!(l.len(), 13);
    assert_eq!(l[12], "a další: 10");
}
