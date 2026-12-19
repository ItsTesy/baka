#[path = "sync_util.rs"]
mod util;

use serde_json::{Value, json};
use util::*;

const MON: &str = "2026-10-05";

fn push(list: &mut Value, item: Value) {
    list.as_array_mut().unwrap().push(item);
}

#[test]
fn new_and_edited_marks() {
    let (server, core, _dir) = ready("feeds-marks", MON);
    assert_eq!(sync(&core, "2026-10-05T07:00:00")["notifications"], json!([]));

    let mut marks = sync_data("marks.json");
    let mut fresh = marks["Subjects"][1]["Marks"][0].clone();
    fresh["Id"] = json!("MK004");
    fresh["MarkText"] = json!("1");
    fresh["Caption"] = json!("Optika");
    fresh["Weight"] = json!(2);
    fresh["EditDate"] = json!("2026-10-05T09:00:00+02:00");
    // count-new style flags must not matter
    fresh["IsNew"] = json!(false);
    push(&mut marks["Subjects"][1]["Marks"], fresh);
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T10:00:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["title"], "Nová známka");
    assert_eq!(n["route"], "#/znamky?mark=MK004");
    assert_eq!(lines(n), vec!["Fyzika: 1 (Optika, váha 2)"]);

    marks["Subjects"][0]["Marks"][0]["MarkText"] = json!("1");
    marks["Subjects"][0]["Marks"][0]["EditDate"] = json!("2026-10-05T11:00:00+02:00");
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T12:00:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["title"], "Změněná známka");
    assert_eq!(lines(n), vec!["Matematika: 1 (Zlomky, váha 2)"]);

    let mut more = marks.clone();
    for (i, id) in ["MK005", "MK006"].iter().enumerate() {
        let mut m = marks["Subjects"][0]["Marks"][1].clone();
        m["Id"] = json!(id);
        m["EditDate"] = json!(format!("2026-10-06T0{}:00:00+02:00", i + 8));
        push(&mut more["Subjects"][0]["Marks"], m);
    }
    server.route("GET /api/3/marks", 200, &more.to_string());
    let out = sync(&core, "2026-10-06T12:00:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["title"], "Nové známky");
    assert_eq!(lines(n).len(), 2);
}

#[test]
fn first_matching_rule_wins_across_visible_items_without_mixing_conditions() {
    let (server, core, _dir) = ready("feeds-rules", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "mod.notificationRules", json!(true));
    set(&core, &format!("pluginData.notificationRules.{pid}"), json!([
        {"feed":"marks", "preset":"file:///not-a-tone"},
        {"feed":"marks", "teacher":"TA", "subject":"F2", "preset":"vibrate"},
        {"feed":"marks", "grade":2.5, "comparison":"better", "subject":"F2", "teacher":"TB", "preset":"double"},
        {"feed":"marks", "grade":4, "comparison":"worse", "preset":"silent"},
        {"feed":"marks", "preset":"short"}
    ]));
    sync(&core, "2026-10-05T07:00");
    let mut marks = sync_data("marks.json");
    push(&mut marks["Subjects"][0]["Marks"], json!({"Id":"m1", "TeacherId":"TA", "MarkText":"5", "EditDate":"08:00"}));
    push(&mut marks["Subjects"][1]["Marks"], json!({"Id":"m2", "TeacherId":"TB", "MarkText":"2−", "EditDate":"08:10"}));
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T09:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["preset"], "double");
    assert_eq!(n["route"], "#/znamky");
    assert_eq!(lines(n), vec!["Matematika: 5", "Fyzika: 2−"]);

    set(&core, "mod.betterNotifications", json!(true));
    set(&core, &format!("pluginData.betterNotifications.{pid}"), json!({"marks":{"muted":["F2"]}}));
    push(&mut marks["Subjects"][1]["Marks"], json!({"Id":"m3", "TeacherId":"TB", "MarkText":"1"}));
    push(&mut marks["Subjects"][0]["Marks"], json!({"Id":"m4", "TeacherId":"TA", "MarkText":"4"}));
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T10:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["preset"], "silent");
    assert_eq!(n["route"], "#/znamky?mark=m4");

    push(&mut marks["Subjects"][0]["Marks"], json!({"Id":"points", "MarkText":"5", "IsPoints":true, "PointsText":"5/20"}));
    server.route("GET /api/3/marks", 200, &marks.to_string());
    assert_eq!(of_channel(&sync(&core, "2026-10-05T11:00"), "marks")[0]["preset"], "short");
    set(&core, "mod.safeMode", json!(true));
    push(&mut marks["Subjects"][1]["Marks"], json!({"Id":"m5", "TeacherId":"TB", "MarkText":"1"}));
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T12:00");
    let n = &of_channel(&out, "marks")[0];
    assert!(n.get("preset").is_none());
    assert_eq!(n["text"], "Fyzika: 1");
}

#[test]
fn spoilers_redact_mark_values_before_templates_and_skip_grade_specific_sounds() {
    let (server, core, _dir) = ready("feeds-spoilers", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "mod.gradeSpoilers", json!(true));
    set(&core, "mod.notificationRules", json!(true));
    set(&core, &format!("pluginData.notificationRules.{pid}"), json!([
        {"feed":"marks", "grade":5, "comparison":"eq", "preset":"double"},
        {"feed":"marks", "subject":"M1", "preset":"vibrate"}
    ]));
    set(&core, "mod.betterNotifications", json!(true));
    set(&core, &format!("pluginData.betterNotifications.{pid}"), json!({
        "marks":{"title":"{body}", "body":"{title}: {body}"}
    }));
    sync(&core, "2026-10-05T07:00");
    let mut marks = sync_data("marks.json");
    push(&mut marks["Subjects"][0]["Marks"], json!({"Id":"secret", "MarkText":"5", "Caption":"5", "Weight":3}));
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T08:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["title"], "Matematika");
    assert_eq!(n["text"], "Nová známka: Matematika");
    assert_eq!(n["preset"], "vibrate");
    assert_eq!(n["redacted"], true);

    let m = &mut marks["Subjects"][0]["Marks"][0];
    m["EditDate"] = json!("2026-10-05T09:00");
    m["IsPoints"] = json!(true);
    m["PointsText"] = json!("6/25");
    m["CalculatedMarkText"] = json!("5");
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T09:05");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["text"], "Změněná známka: Matematika");
    assert_eq!(n["preset"], "vibrate");

    set(&core, "mod.gradeSpoilers", json!(false));
    marks["Subjects"][0]["Marks"][0]["EditDate"] = json!("2026-10-05T10:00");
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T10:05");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["preset"], "double");
    assert!(n["title"].as_str().unwrap().contains("6/25"));
}

#[test]
fn komens_received_and_noticeboard() {
    let (server, core, _dir) = ready("feeds-komens", MON);
    sync(&core, "2026-10-05T07:00:00");

    let mut received = sync_data("komens_received.json");
    let mut m = received["Messages"][1].clone();
    m["Id"] = json!("  KM102");
    m["Title"] = json!("Změna rozvrhu na exkurzi");
    m["SentDate"] = json!("2026-10-05T08:00:00+02:00");
    push(&mut received["Messages"], m);
    server.route("POST /api/3/komens/messages/received", 200, &received.to_string());
    let out = sync(&core, "2026-10-05T08:30:00");
    let n = &of_channel(&out, "komens")[0];
    assert_eq!(n["title"], "Vzorová Iva");
    assert_eq!(n["text"], "Změna rozvrhu na exkurzi");
    assert_eq!(n["route"], "#/komens/prijate/%20%20KM102");

    let mut board = sync_data("komens_noticeboard.json");
    let mut b = board["Messages"][0].clone();
    b["Id"] = json!("NB201");
    b["Title"] = json!("");
    b["Text"] = json!("<div>Zítra&nbsp;<b>nejede</b> bus</div>");
    b["SentDate"] = json!("2026-10-05T09:00:00+02:00");
    push(&mut board["Messages"], b);
    let mut m = received["Messages"][0].clone();
    m["Id"] = json!("KM103");
    m["Title"] = json!("Prosba");
    m["SentDate"] = json!("2026-10-05T10:00:00+02:00");
    push(&mut received["Messages"], m);
    server.route("POST /api/3/komens/messages/received", 200, &received.to_string());
    server.route("POST /api/3/komens/messages/noticeboard", 200, &board.to_string());
    let out = sync(&core, "2026-10-05T11:00:00");
    let n = &of_channel(&out, "komens")[0];
    assert_eq!(n["title"], "Nové zprávy");
    assert_eq!(n["route"], "#/komens/prijate");
    assert_eq!(lines(n), vec!["Nástěnka, Modelová Lea: Zítra nejede bus", "Fiktivní Eva: Prosba"]);
}

#[test]
fn muted_senders_are_consumed_before_combining_mailboxes() {
    let (server, core, _dir) = ready("feeds-mute-senders", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "mod.muteSenders", json!(true));
    set(&core, "mod.notificationRules", json!(true));
    set(&core, &format!("pluginData.notificationRules.{pid}"), json!([
        {"feed":"komens", "teacher":"A", "preset":"silent"},
        {"feed":"komens", "teacher":"B", "preset":"double"}
    ]));
    set(&core, &format!("pluginData.mutedSenders.{pid}"), json!([
        {"id":"A", "name":"Same name"}, {"id":"", "name":"Board"}
    ]));
    sync(&core, "2026-10-05T07:00");
    let mut mail = sync_data("komens_received.json");
    push(&mut mail["Messages"], json!({"Id":"1", "Sender":{"Id":"A","Name":"Renamed"}, "Title":"Hidden"}));
    push(&mut mail["Messages"], json!({"Id":"2", "Sender":{"Id":"B","Name":"Same name"}, "Title":"Visible"}));
    let mut board = sync_data("komens_noticeboard.json");
    push(&mut board["Messages"], json!({"Id":"3", "Sender":{"Name":"Board"}, "Title":"Notice"}));
    server.route("POST /api/3/komens/messages/received", 200, &mail.to_string());
    server.route("POST /api/3/komens/messages/noticeboard", 200, &board.to_string());
    let out = sync(&core, "2026-10-05T08:00");
    let n = &of_channel(&out, "komens")[0];
    assert_eq!(n["route"], "#/komens/prijate/2");
    assert_eq!(n["title"], "Same name");
    assert_eq!(n["text"], "Visible");
    assert_eq!(n["preset"], "double");

    set(&core, "mod.safeMode", json!(true));
    assert!(of_channel(&sync(&core, "2026-10-05T09:00"), "komens").is_empty());
    push(&mut board["Messages"], json!({"Id":"4", "Sender":{"Id":"A"}, "Title":"Unmuted"}));
    server.route("POST /api/3/komens/messages/noticeboard", 200, &board.to_string());
    assert_eq!(of_channel(&sync(&core, "2026-10-05T10:00"), "komens")[0]["route"], "#/komens/nastenka/4");
}

#[test]
fn templates_count_only_visible_changes_and_do_not_expand_school_text() {
    let (server, core, _dir) = ready("feeds-templates", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "mod.betterNotifications", json!(true));
    set(&core, &format!("pluginData.betterNotifications.{pid}"), json!({
        "marks": {"muted":["M1"], "title":"{title}: {count}", "body":"{date} / {body}"},
        "homework": {"muted":["M1"]}
    }));
    set(&core, "notify", json!({"homeworkReminder":true}));
    sync(&core, "2026-10-05T07:00");
    let mut marks = sync_data("marks.json");
    for i in 0..2 {
        let subject = &mut marks["Subjects"][i];
        let mut m = subject["Marks"][0].clone();
        m["Id"] = json!(format!("mark{i}"));
        m["Caption"] = json!("Test {count}");
        push(&mut subject["Marks"], m);
    }
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T18:00");
    let n = &of_channel(&out, "marks")[0];
    assert_eq!(n["route"], "#/znamky?mark=mark1");
    assert_eq!(n["title"], "Nová známka: 1");
    assert!(n["text"].as_str().unwrap().starts_with("2026-10-05 / Fyzika: "));
    assert!(n["text"].as_str().unwrap().contains("Test {count}"));
    assert!(of_channel(&out, "homeworkReminder").is_empty());
    set(&core, "mod.safeMode", json!(true));
    assert_eq!(sync(&core, "2026-10-05T18:05")["notifications"], json!([]));
    marks["Subjects"][0]["Marks"][0]["EditDate"] = json!("2026-10-05T18:06");
    server.route("GET /api/3/marks", 200, &marks.to_string());
    let out = sync(&core, "2026-10-05T18:10");
    assert_eq!(of_channel(&out, "marks")[0]["title"], "Změněná známka");
    set(&core, "mod.safeMode", json!(false));
    server.route("GET /api/3/homeworks?from=2026-06-30&to=2027-09-01", 200, r#"{"Homeworks":[]}"#);
    assert!(of_channel(&sync(&core, "2026-10-05T18:15"), "homework").is_empty());
}

#[test]
fn private_notifications_never_include_account_or_message_templates() {
    let (server, core, _dir) = ready("feeds-private", MON);
    let pid = core.active_profile_id().unwrap();
    set(&core, "mod.privacy", json!(true));
    set(&core, "mod.notificationRules", json!(true));
    set(&core, &format!("pluginData.notificationRules.{pid}"), json!([{"feed":"komens", "preset":"double"}]));
    set(&core, "mod.betterNotifications", json!(true));
    set(&core, &format!("pluginData.betterNotifications.{pid}"), json!({
        "komens":{"title":"Private {profile}", "body":"{body}"}
    }));
    sync(&core, "2026-10-05T07:00");
    let mut mail = sync_data("komens_received.json");
    push(&mut mail["Messages"], json!({"Id":"4", "Sender":{"Name":"Teacher"}, "Title":"Secret"}));
    server.route("POST /api/3/komens/messages/received", 200, &mail.to_string());
    let n = &of_channel(&sync(&core, "2026-10-05T07:15"), "komens")[0];
    assert_eq!(n["title"], "Baka");
    assert!(!n["text"].as_str().unwrap().contains("Secret"));
    assert!(n.get("preset").is_none());
    assert_eq!(n["route"], "#/komens/prijate/4");
}

#[test]
fn homework_and_events() {
    let (server, core, _dir) = ready("feeds-hw", MON);
    set(&core, "notify", json!({"events": true}));
    sync(&core, "2026-10-05T07:00:00");
    assert_eq!(server.count("GET", "/api/3/events/my"), 1);

    let mut hw = sync_data("homeworks.json");
    let mut h = hw["Homeworks"][0].clone();
    h["ID"] = json!("HWAAA2");
    h["Subject"] = json!({"Id": "F2", "Abbrev": "F", "Name": "Fyzika"});
    h["DateEnd"] = json!("2026-10-08T00:00:00+02:00");
    push(&mut hw["Homeworks"], h);
    server.route("GET /api/3/homeworks?from=2026-06-30&to=2027-09-01", 200, &hw.to_string());

    let mut mine = sync_data("events_my.json");
    let mut e = sync_data("events.json")["Events"][0].clone();
    e["Id"] = json!("EVT02");
    e["Title"] = json!("Divadlo");
    e["Times"][0]["StartTime"] = json!("2026-10-21T18:00:00+02:00");
    push(&mut mine["Events"], e);
    server.route("GET /api/3/events/my", 200, &mine.to_string());

    let out = sync(&core, "2026-10-05T15:00:00");
    let n = &of_channel(&out, "homework")[0];
    assert_eq!(n["title"], "Nový úkol");
    assert_eq!(n["route"], "#/ukoly?id=HWAAA2");
    assert_eq!(lines(n), vec!["Fyzika, odevzdat do Čt 8. 10."]);
    let n = &of_channel(&out, "events")[0];
    assert_eq!(n["title"], "Nová akce");
    assert_eq!(n["route"], "#/akce?id=EVT02");
    assert_eq!(lines(n), vec!["Divadlo, St 21. 10."]);
}

#[test]
fn homework_edit_completion_and_cancellation_are_distinct() {
    let (server, core, _dir) = ready("feeds-edits", MON);
    let path = "GET /api/3/homeworks?from=2026-06-30&to=2027-09-01";
    let mut hw = sync_data("homeworks.json");
    hw["Homeworks"][0]["ID"] = json!("A /B");
    server.route(path, 200, &hw.to_string());
    sync(&core, "2026-10-05T07:00");
    hw["Homeworks"][0]["Content"] = json!("New text");
    server.route(path, 200, &hw.to_string());
    let out = sync(&core, "2026-10-05T08:00");
    let n = &of_channel(&out, "homework")[0];
    assert_eq!(n["title"], "Změněný úkol");
    assert_eq!(n["route"], "#/ukoly?id=A%20%2FB");

    hw["Homeworks"][0]["Finished"] = json!(true);
    server.route(path, 200, &hw.to_string());
    assert_eq!(sync(&core, "2026-10-05T09:00")["notifications"], json!([]));
    hw["Homeworks"][0]["Finished"] = json!(false);
    server.route(path, 200, &hw.to_string());
    assert_eq!(sync(&core, "2026-10-05T10:00")["notifications"], json!([]));
    server.route(path, 200, "{}");
    assert_eq!(sync(&core, "2026-10-05T11:00")["notifications"], json!([]));
    server.route(path, 200, r#"{"Homeworks":[]}"#);
    let out = sync(&core, "2026-10-05T12:00");
    let n = &of_channel(&out, "homework")[0];
    assert_eq!(n["title"], "Zrušený úkol");
    assert_eq!(n["route"], "#/ukoly");
    assert_eq!(sync(&core, "2026-10-05T13:00")["notifications"], json!([]));
}

#[test]
fn profile_mute_consumes_changes_and_reminders_across_midnight() {
    let (server, core, _dir) = ready("feeds-night", MON);
    let first = core.active_profile_id().unwrap();
    let mut user: Value = serde_json::from_str(&data("user_student.json")).unwrap();
    user["UserUID"] = json!("OTHER");
    server.route("GET /api/3/user", 200, &user.to_string());
    let second = login(&core)["profile"]["id"].as_str().unwrap().to_string();
    assert_ne!(first, second);
    set(&core, "mod.notificationRules", json!(true));
    set(&core, &format!("pluginData.notificationRules.{first}"), json!([
        {"feed":"homeworkReminder", "subject":"M1", "teacher":"UT0", "preset":"vibrate"}
    ]));
    set(&core, &format!("pluginData.notificationRules.{second}"), json!([
        {"feed":"homeworkReminder", "preset":"double"}
    ]));
    set(&core, "notify", json!({"homeworkReminder":true}));
    let key = format!("notify.{second}");
    set(&core, &key, json!({"quiet":true, "quietFrom":"18:00"}));
    assert_eq!(sync(&core, "2026-10-05T17:59")["notifications"], json!([]));
    let out = sync(&core, "2026-10-05T18:00");
    let reminders = of_channel(&out, "homeworkReminder");
    assert_eq!(reminders.len(), 1);
    assert_eq!(reminders[0]["profile"], first);
    assert_eq!(reminders[0]["route"], "#/ukoly?id=HWAAA1");
    assert_eq!(reminders[0]["preset"], "vibrate");
    assert_eq!(sync(&core, "2026-10-05T19:00")["notifications"], json!([]));

    let mut hw = sync_data("homeworks.json");
    hw["Homeworks"][0]["DateEnd"] = json!("2026-10-07T00:00:00+02:00");
    server.route("GET /api/3/homeworks?from=2026-06-30&to=2027-09-01", 200, &hw.to_string());
    let out = sync(&core, "2026-10-06T06:59");
    let updates = of_channel(&out, "homework");
    assert_eq!(updates.len(), 1);
    assert_eq!(updates[0]["profile"], first);
    assert_eq!(sync(&core, "2026-10-06T07:00")["notifications"], json!([]));
    set(&core, &key, Value::Null);
    assert_eq!(of_channel(&sync(&core, "2026-10-06T18:00"), "homeworkReminder").len(), 2);
}

#[test]
fn event_lead_is_per_occurrence_not_per_list() {
    let (server, core, _dir) = ready("feeds-occurrences", MON);
    let events = json!({"Events":[{
        "Id":"a+b", "Title":"Sport", "Times":[
            {"WholeDay":true,"StartTime":"2026-10-06T00:00:00+02:00"},
            {"WholeDay":true,"StartTime":"2026-10-07T00:00:00+02:00"}
        ]
    }]});
    server.route("GET /api/3/events", 200, &events.to_string());
    server.route("GET /api/3/events/my", 200, &events.to_string());
    set(&core, "notify", json!({"eventReminder":true, "eventHours":3}));
    assert_eq!(sync(&core, "2026-10-05T20:59")["notifications"], json!([]));
    let out = sync(&core, "2026-10-05T21:00");
    let n = &of_channel(&out, "eventReminder")[0];
    assert_eq!(n["route"], "#/akce?id=a%2Bb");
    assert_eq!(lines(n), vec!["Sport, Út 6. 10."]);
    assert_eq!(sync(&core, "2026-10-05T22:00")["notifications"], json!([]));
    let out = sync(&core, "2026-10-06T21:00");
    assert_eq!(lines(&of_channel(&out, "eventReminder")[0]), vec!["Sport, St 7. 10."]);
}

#[test]
fn rights_gate_new_feeds_and_first_access_is_a_baseline() {
    let (server, core, _dir) = ready("feeds-rights", MON);
    let measures = "/api/3/marks/measures";
    let payments = baka_core::canon::regular_payments(1);
    set(&core, "notify", json!({"measures":true,"payments":true}));
    sync(&core, "2026-10-05T06:00");
    assert_eq!(server.count("GET", measures), 0);
    assert_eq!(server.count("GET", &payments), 0);

    let mut user: Value = serde_json::from_str(&data("user_student.json")).unwrap();
    push(&mut user["EnabledModules"][1]["Rights"], json!("ShowManners"));
    push(&mut user["EnabledModules"], json!({"Module":"Payments","Rights":["RegularPaymentsEnabled"]}));
    server.route("GET /api/3/user", 200, &user.to_string());
    assert_eq!(get(&core, "/api/3/user")["ok"], true);
    let mut m = json!({"PedagogicalMeasures":[
        {"SchoolYear":"2026/27","Semester":"1","TypeLabel":"Pochvala","TypeId":"pTU","Text":"A","Date":MON},
        {"SchoolYear":"2026/27","Semester":"1","TypeLabel":"Pochvala","TypeId":"pTU","Text":"B","Date":MON}
    ]});
    let mut pay = json!({"Payments":[{"PaymentId":17, "Title":"Sport", "Amount":123.5,
        "OriginalAmount":123.5, "Status":"BeforeDueDate", "DueDate":"2026-10-06T00:00:00+02:00"}]});
    server.route(&format!("GET {measures}"), 200, &m.to_string());
    server.route(&format!("GET {payments}"), 200, &pay.to_string());
    assert_eq!(sync(&core, "2026-10-05T07:00")["notifications"], json!([]));
    m["PedagogicalMeasures"].as_array_mut().unwrap().reverse();
    m["PedagogicalMeasures"][0]["Text"] = json!("C");
    pay["Payments"][0]["Amount"] = json!(100);
    server.route(&format!("GET {measures}"), 200, &m.to_string());
    server.route(&format!("GET {payments}"), 200, &pay.to_string());
    let out = sync(&core, "2026-10-05T08:00");
    let n = &of_channel(&out, "measures")[0];
    assert_eq!(n["title"], "Změněné výchovné opatření");
    assert_eq!(n["route"], "#/opatreni");
    let n = &of_channel(&out, "payments")[0];
    assert_eq!(n["route"], "#/platby/platba/17");
    assert_eq!(n["title"], "Změna platby");
    let out = sync(&core, "2026-10-06T08:00");
    assert_eq!(of_channel(&out, "payments")[0]["title"], "Platba k úhradě");
    assert_eq!(sync(&core, "2026-10-06T09:00")["notifications"], json!([]));
}

#[test]
fn late_category_is_silent() {
    let (server, core, _dir) = ready("feeds-late", MON);
    sync(&core, "2026-10-05T07:00:00");
    assert_eq!(server.count("GET", "/api/3/events"), 0);
    set(&core, "notify", json!({"events": true}));
    let out = sync(&core, "2026-10-05T08:00:00");
    assert!(of_channel(&out, "events").is_empty(), "{out}");
    assert_eq!(server.count("GET", "/api/3/events"), 1);
}

#[test]
fn forbidden_feeds_are_skipped_without_failing() {
    let (server, core, _dir) = ready("feeds-403", MON);
    server.route("GET /api/3/marks", 403, r#"{"Message":"Some privilege is missing."}"#);
    let out = sync(&core, "2026-10-05T07:00:00");
    assert_eq!(out["ok"], true, "{out}");
    server.route("GET /api/3/marks", 200, &sync_data("marks.json").to_string());
    let out = sync(&core, "2026-10-05T08:00:00");
    assert!(of_channel(&out, "marks").is_empty(), "first readable answer is a baseline: {out}");
}

#[test]
fn one_system_notification_after_eight_failures() {
    let (server, core, _dir) = ready("feeds-fail", MON);
    sync(&core, "2026-10-05T07:00:00");
    server.state().down = true;
    for i in 1..=7 {
        let out = sync(&core, &format!("2026-10-05T08:{i:02}:00"));
        assert_eq!(out["ok"], false);
        assert_eq!(out["notifications"], json!([]), "run {i}: {out}");
    }
    let before = server.requests().len();
    let out = sync(&core, "2026-10-05T08:30:00");
    assert_eq!(server.requests().len() - before, 1, "a dead server is asked once per run");
    let sys = of_channel(&out, "system");
    assert_eq!(sys.len(), 1, "{out}");
    assert_eq!(sys[0]["title"], "Synchronizace nefunguje");
    assert!(sys[0]["text"].as_str().unwrap().contains("školní server"));
    let out = sync(&core, "2026-10-05T08:40:00");
    assert_eq!(out["notifications"], json!([]), "only once");

    server.state().down = false;
    let out = sync(&core, "2026-10-05T09:00:00");
    assert_eq!(out["ok"], true);
    assert_eq!(out["notifications"], json!([]), "cached answers during the outage are not news");
}

#[test]
fn counter_restarts_after_success() {
    let (server, core, _dir) = ready("feeds-reset", MON);
    sync(&core, "2026-10-05T07:00:00");
    server.state().down = true;
    for i in 1..=7 {
        sync(&core, &format!("2026-10-05T08:{i:02}:00"));
    }
    server.state().down = false;
    sync(&core, "2026-10-05T09:00:00");
    server.state().down = true;
    for i in 1..=7 {
        let out = sync(&core, &format!("2026-10-05T10:{i:02}:00"));
        assert!(of_channel(&out, "system").is_empty());
    }
    let out = sync(&core, "2026-10-05T10:30:00");
    assert_eq!(of_channel(&out, "system").len(), 1);
}

#[test]
fn expired_login_gives_one_notification() {
    let (server, core, _dir) = ready("feeds-auth", MON);
    sync(&core, "2026-10-05T07:00:00");
    server.expire_access();
    server.revoke_refresh();
    server.state().password = "changed".into();
    let out = sync(&core, "2026-10-05T08:00:00");
    let sys = of_channel(&out, "system");
    assert_eq!(sys.len(), 1, "{out}");
    assert_eq!(sys[0]["route"], "#/ucty");
    let grants = server.state().password_grants;
    let out = sync(&core, "2026-10-05T09:00:00");
    assert_eq!(out["notifications"], json!([]));
    assert_eq!(server.state().password_grants, grants, "no password retries while auth is required");
}

#[test]
fn bad_now_is_an_error() {
    let (_server, core, _dir) = ready("feeds-now", MON);
    let out = cmd(&core, json!({"cmd": "sync", "now": "yesterday"}));
    assert_eq!(out["ok"], false);
    assert!(out["error"].as_str().unwrap().contains("bad now"));
}
