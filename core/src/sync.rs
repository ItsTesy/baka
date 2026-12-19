use std::borrow::Cow;
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::path::Path;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::accounts::Profile;
use crate::i18n::{day_label, hour_label, t, tf};
use crate::{CallOpts, Core, cache, canon, lock, now_ms, settings, sha256_hex, widget};

pub const FAIL_LIMIT: u32 = 8;
const MAX_LINES: usize = 12;
pub(crate) const FREE_DAYS: &[&str] = &["Celebration", "DirectorDay", "Holiday", "Weekend"];

static RUN: Mutex<()> = Mutex::new(());

pub fn run(core: &Core, now: Option<&str>, manual: bool) -> Value {
    run_with_permission(core, now, manual, true)
}

pub(crate) fn run_with_permission(core: &Core, now: Option<&str>, manual: bool, briefing_allowed: bool) -> Value {
    let _one_at_a_time = lock(&RUN);
    let fixed_time = now.is_some();
    let now = match resolve_now(now) {
        Ok(n) => n,
        Err(e) => return json!({"ok": false, "notifications": [], "widgetChanged": false, "error": e}),
    };
    let stamp = now.stamp();
    let before = widget::build(core, Some(&stamp));
    let settings = core.settings();
    let profiles = core.profiles();
    let mut reports = Vec::new();
    for profile in &profiles {
        let mut notify = Notify::new(&settings, &profile.id);
        if !briefing_allowed {
            notify.briefing = None;
        }
        if !manual && !notify.any() && !notify.briefing_due(now.minutes) {
            continue;
        }
        let cx = Cx {
            core,
            lang: settings["language"].as_str().unwrap_or("en"),
            today: now.date.clone(),
            minutes: now.minutes,
            manual,
            notify,
            subjects: &settings["subjects"],
            multi: profiles.len() > 1,
            ts: now_ms(),
        };
        let (items, error) = sync_profile(&cx, profile);
        if !items.is_empty() || error.is_some() {
            reports.push((profile, items, error));
        }
    }
    let mut notifications = Vec::new();
    let mut errors = Vec::new();
    if !reports.is_empty() {
        // A later profile's requests may have taken minutes. Check muting and removal again.
        let current = core.settings();
        let end = (!fixed_time).then(|| resolve_now(None).ok()).flatten();
        let minutes = end.as_ref().map_or(now.minutes, |n| n.minutes);
        for (profile, items, error) in reports {
            if core.with_current_profile(profile, || ()).is_none() {
                continue;
            }
            let prefs = Notify::new(&current, &profile.id);
            if !prefs.quiet(now.minutes) && !prefs.quiet(minutes) {
                let initial = Notify::new(&settings, &profile.id);
                for mut item in items {
                    let channel = text(&item, "channel");
                    let enabled = match channel {
                        "system" => prefs.any() || prefs.briefing_due(minutes),
                        "tomorrowBriefing" => prefs.briefing_due(minutes)
                            && end.as_ref().is_none_or(|n| n.date == now.date)
                            && initial.rule("homework") == prefs.rule("homework")
                            && initial.rule("timetable") == prefs.rule("timetable"),
                        _ => prefs.on(channel),
                    };
                    if !enabled || initial.rule(channel) != prefs.rule(channel)
                        || (channel == "komens" && initial.muted_senders != prefs.muted_senders)
                    {
                        continue;
                    }
                    let marks = channel == "marks";
                    if prefs.private || initial.private {
                        item["title"] = json!("Baka");
                        item["text"] = json!(t(current["language"].as_str().unwrap_or("en"), "private"));
                        item["private"] = json!(true);
                        item.as_object_mut().unwrap().remove("preset");
                    } else if marks && prefs.hide_grades && !initial.hide_grades {
                        // Spoilers were enabled while a different profile was syncing.
                        let lang = current["language"].as_str().unwrap_or("en");
                        item["title"] = json!(t(lang, "marks.titleN"));
                        item["text"] = json!(t(lang, "private"));
                        item.as_object_mut().unwrap().remove("preset");
                    } else if initial.signals != prefs.signals && settings::NOTIFY_KINDS.contains(&channel) {
                        continue;
                    }
                    if marks && (prefs.hide_grades || initial.hide_grades) {
                        item["redacted"] = json!(true);
                    }
                    notifications.push(item);
                }
            }
            if let Some(e) = error {
                errors.push(if prefs.private { e } else { format!("{}: {e}", profile.name) });
            }
        }
    }
    let after = widget::build(core, Some(&stamp));
    json!({
        "ok": errors.is_empty(),
        "notifications": notifications,
        "widgetChanged": before != after,
        "error": errors.join("; "),
    })
}

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct Now {
    pub date: String,
    pub minutes: i64,
    second: u32,
}

impl Now {
    pub fn stamp(&self) -> String {
        format!("{}T{:02}:{:02}:{:02}", self.date, self.minutes / 60, self.minutes % 60, self.second)
    }
}

pub(crate) fn resolve_now(now: Option<&str>) -> Result<Now, String> {
    let owned;
    let s = match now.map(str::trim).filter(|s| !s.is_empty()) {
        Some(s) => s,
        None => {
            owned = crate::local_now();
            &owned
        }
    };
    let bad = || format!("bad now value {s:?}");
    let (y, m, d) = canon::parse_date(s).ok_or_else(bad)?;
    let time = match s.get(10..) {
        None | Some("") => "00:00:00",
        Some(rest) => rest.strip_prefix('T').or_else(|| rest.strip_prefix(' ')).ok_or_else(bad)?,
    };
    let mut parts = time.split(':').map(|p| p.get(..2).unwrap_or(p).parse::<u32>());
    let h = parts.next().ok_or_else(bad)?.map_err(|_| bad())?;
    let mi = parts.next().unwrap_or(Ok(0)).map_err(|_| bad())?;
    let sec = parts.next().unwrap_or(Ok(0)).map_err(|_| bad())?;
    if h > 23 || mi > 59 || sec > 59 {
        return Err(bad());
    }
    Ok(Now { date: format!("{y:04}-{m:02}-{d:02}"), minutes: (h * 60 + mi) as i64, second: sec })
}

#[derive(Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
struct AlertRule<'a> {
    feed: &'a str,
    preset: &'a str,
    #[serde(default)]
    subject: &'a str,
    #[serde(default)]
    teacher: &'a str,
    #[serde(default)]
    grade: Option<f64>,
    #[serde(default)]
    comparison: &'a str,
}

impl AlertRule<'_> {
    fn matches_grade(&self, grade: Option<f64>) -> bool {
        let Some(threshold) = self.grade else { return self.comparison.is_empty() };
        let Some(grade) = grade else { return false };
        if !(1.0..=5.0).contains(&threshold) || (threshold * 2.0).fract() != 0.0 { return false; }
        match self.comparison {
            "" | "eq" => grade == threshold,
            "better" => grade <= threshold,
            "worse" => grade >= threshold,
            _ => false,
        }
    }
}

fn numeric_grade(mark: &str) -> Option<f64> {
    let (digit, suffix) = mark.trim().split_at_checked(1)?;
    let grade = digit.parse::<u8>().ok()?;
    match suffix {
        "" | ".0" | ",0" if (1..=5).contains(&grade) => Some(grade as f64),
        "-" | "–" | "−" | ".5" | ",5" if (1..=4).contains(&grade) => Some(grade as f64 + 0.5),
        _ => None,
    }
}

fn school_id(value: &Value) -> Cow<'_, str> {
    match value {
        Value::String(s) => Cow::Borrowed(s),
        Value::Number(n) if n.is_u64() => Cow::Owned(n.to_string()),
        _ => Cow::Borrowed(""),
    }
}

// One sound per grouped notification. An earlier rule may match a later visible item.
#[derive(Default)]
struct Signal(Option<usize>);

impl Signal {
    fn consider(&mut self, prefs: &Notify, feed: &str, subject: &str, teacher: &str, grade: Option<f64>) {
        let end = self.0.unwrap_or(prefs.signals.len());
        if let Some(i) = prefs.signals[..end].iter().position(|r| {
            r.feed == feed && (r.subject.is_empty() || r.subject == subject)
                && (r.teacher.is_empty() || r.teacher == teacher) && r.matches_grade(grade)
        }) {
            self.0 = Some(i);
        }
    }
}

struct Notify<'a> {
    defaults: &'a Value,
    profile: &'a Value,
    rules: &'a Value,
    signals: Vec<AlertRule<'a>>,
    hide_grades: bool,
    muted_senders: &'a [Value],
    briefing: Option<i64>,
    private: bool,
}

impl<'a> Notify<'a> {
    fn new(settings: &'a Value, pid: &str) -> Self {
        let enabled = |key: &str| settings["mod.safeMode"] != true && settings[key] == true;
        Self {
            defaults: &settings["notify"],
            profile: &settings[format!("notify.{pid}")],
            rules: if enabled("mod.betterNotifications") {
                &settings[format!("pluginData.betterNotifications.{pid}")]
            } else {
                &Value::Null
            },
            signals: if enabled("mod.notificationRules") && !enabled("mod.privacy") {
                settings[format!("pluginData.notificationRules.{pid}")].as_array().into_iter().flatten().take(32)
                    .filter(|v| v.is_object())
                    .filter_map(|v| AlertRule::deserialize(v).ok())
                    .filter(|r| settings::NOTIFY_KINDS.contains(&r.feed)
                        && matches!(r.preset, "default" | "short" | "double" | "vibrate" | "silent")
                        && r.subject.len() <= 128 && r.teacher.len() <= 128)
                    .collect()
            } else {
                Vec::new()
            },
            hide_grades: enabled("mod.gradeSpoilers"),
            muted_senders: if enabled("mod.muteSenders") {
                settings[format!("pluginData.mutedSenders.{pid}")].as_array().map(Vec::as_slice).unwrap_or_default()
            } else {
                &[]
            },
            briefing: enabled("mod.tomorrowBriefing").then(|| {
                settings[format!("pluginData.briefing.{pid}")]["hour"].as_i64().filter(|h| (15..=22).contains(h)).unwrap_or(18)
            }),
            private: enabled("mod.privacy"),
        }
    }

    fn briefing_due(&self, minutes: i64) -> bool {
        self.briefing.is_some_and(|hour| minutes >= hour * 60)
    }

    fn rule(&self, channel: &str) -> &Value {
        match channel {
            "homeworkReminder" => &self.rules["homework"],
            "eventReminder" => &self.rules["events"],
            "classification" => &self.rules["timetable"],
            "tomorrowBriefing" | "system" => &Value::Null,
            _ => &self.rules[channel],
        }
    }

    fn muted(&self, channel: &str, subject: &str) -> bool {
        !subject.is_empty() && self.rule(channel)["muted"].as_array().is_some_and(|ids| ids.iter().any(|id| id == subject))
    }

    fn muted_sender(&self, sender: &Value) -> bool {
        self.muted_senders.iter().any(|rule| {
            let id = text(rule, "id");
            if id.is_empty() {
                let name = text(rule, "name");
                !name.is_empty() && name == text(sender, "Name")
            } else {
                id == text(sender, "Id") || sender["Id"].as_u64().is_some_and(|n| n.to_string() == id)
            }
        })
    }

    fn get(&self, key: &str) -> &Value {
        self.profile.get(key).unwrap_or(&self.defaults[key])
    }

    fn on(&self, key: &str) -> bool {
        self.get(key).as_bool() == Some(true)
    }

    fn any(&self) -> bool {
        settings::NOTIFY_KINDS.iter().any(|key| self.on(key))
    }

    fn quiet(&self, minute: i64) -> bool {
        if !self.on("quiet") {
            return false;
        }
        let time = |key| self.get(key).as_str().and_then(settings::minutes);
        match (time("quietFrom"), time("quietTo")) {
            (Some(start), Some(end)) if start > end => minute >= start || minute < end,
            (Some(start), Some(end)) => minute >= start && minute < end,
            _ => false,
        }
    }
}

struct Cx<'a> {
    core: &'a Core,
    lang: &'a str,
    today: String,
    minutes: i64,
    manual: bool,
    notify: Notify<'a>,
    subjects: &'a Value,
    multi: bool,
    ts: i64,
}

impl Cx<'_> {
    fn t(&self, key: &str) -> String {
        t(self.lang, key)
    }

    fn tf(&self, key: &str, vars: &[(&str, &str)]) -> String {
        tf(self.lang, key, vars)
    }

    fn note(&self, p: &Profile, channel: &str, title: String, lines: &[String], route: String, signal: Signal) -> Value {
        let mut text: Vec<String> = lines.iter().take(MAX_LINES).cloned().collect();
        if lines.len() > MAX_LINES {
            text.push(self.tf("more", &[("count", &(lines.len() - MAX_LINES).to_string())]));
        }
        let title = if self.multi { format!("{title} ({})", p.name) } else { title };
        let body = text.join("\n");
        let rule = self.notify.rule(channel);
        let (title, body) = if rule.is_object() && !self.notify.private {
            let count = lines.len().to_string();
            let vars = [("title", title.as_str()), ("body", body.as_str()), ("count", count.as_str()),
                ("profile", p.name.as_str()), ("date", self.today.as_str())];
            let heading = expand(&rule["title"], &vars, 120, 180).map(|s| s.replace(['\r', '\n'], " "));
            let message = expand(&rule["body"], &vars, 600, 4000);
            (heading.unwrap_or(title), message.unwrap_or(body))
        } else {
            (title, body)
        };
        let mut item = json!({
            "channel": channel,
            "id": format!("{channel}-{}-{}", p.id, self.ts),
            "title": title,
            "text": body,
            "route": route,
            "profile": p.id,
        });
        if let Some(i) = signal.0 {
            let preset = self.notify.signals[i].preset;
            if preset != "default" { item["preset"] = json!(preset); }
        }
        item
    }
}

// Expand once: a school-supplied value containing a token stays literal.
fn expand(template: &Value, vars: &[(&str, &str)], limit: usize, max: usize) -> Option<String> {
    let source = template.as_str()?.trim();
    if source.is_empty() || source.chars().count() > limit {
        return None;
    }
    let mut out = String::new();
    for piece in source.split_inclusive('}') {
        if let Some((prefix, key)) = piece.strip_suffix('}').and_then(|s| s.rsplit_once('{'))
            && let Some((_, value)) = vars.iter().find(|(k, _)| *k == key)
        {
            out.push_str(prefix);
            out.extend(value.chars().take(max + 1));
        } else {
            out.push_str(piece);
        }
        if out.len() > max * 4 {
            break;
        }
    }
    Some(if out.len() <= max { out } else { shorten(&out, max) })
}

#[derive(Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Snapshot {
    timetable: Option<BTreeMap<String, TtEntry>>,
    marks: Option<BTreeMap<String, String>>,
    komens_received: Option<BTreeMap<String, String>>,
    komens_noticeboard: Option<BTreeMap<String, String>>,
    tasks: Option<BTreeMap<String, Task>>,
    homework_window: String,
    briefing_date: String,
    event_ids: Option<BTreeSet<String>>,
    event_sources: [bool; 2],
    homework_reminders: Option<BTreeSet<String>>,
    event_reminders: Option<BTreeSet<String>>,
    classification: Option<BTreeSet<String>>,
    measures: Option<BTreeMap<String, BTreeSet<String>>>,
    payments: Option<BTreeMap<u64, Payment>>,
    failures: u32,
    fail_notified: bool,
    auth_notified: bool,
    last_ok: Option<i64>,
}

#[derive(Serialize, Deserialize)]
struct Task {
    signature: String,
    subject: String,
    #[serde(default)]
    subject_id: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    teacher_id: String,
    due: String,
    open: bool,
}

#[derive(Serialize, Deserialize)]
struct Payment {
    amount: f64,
    original: f64,
    due: bool,
    paid: bool,
}

impl Snapshot {
    fn load(path: &Path) -> Snapshot {
        std::fs::read(path).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
    }

    fn save(&self, path: &Path) -> Result<(), String> {
        let bytes = serde_json::to_vec(self).map_err(|e| e.to_string())?;
        cache::write_atomic(path, &bytes).map_err(|e| format!("cannot save sync state: {e}"))
    }
}

pub fn failures(core: &Core, pid: &str) -> u32 {
    Snapshot::load(&core.sync_dir().join(format!("{pid}.json"))).failures
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct TtEntry {
    date: String,
    hour: String,
    order: i64,
    #[serde(flatten)]
    first: TtChange,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    rest: Vec<TtChange>,
}

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
struct TtChange {
    sig: String,
    what: String,
    #[serde(default)]
    subject_id: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    teacher_id: String,
}

impl TtEntry {
    fn visible_parts<'a>(&'a self, prefs: &'a Notify) -> impl Iterator<Item = &'a TtChange> {
        std::iter::once(&self.first).chain(&self.rest)
            .filter(move |part| !prefs.muted("timetable", &part.subject_id))
    }

    fn signal(&self, prefs: &Notify, signal: &mut Signal) {
        if prefs.signals.is_empty() { return; }
        for part in self.visible_parts(prefs) {
            signal.consider(prefs, "timetable", &part.subject_id, &part.teacher_id, None);
        }
    }

    // Compare both snapshots under today's filters, including simultaneous lessons.
    fn visible<'a>(&'a self, prefs: &'a Notify) -> Option<Cow<'a, TtChange>> {
        let mut parts = self.visible_parts(prefs);
        let mut result = Cow::Borrowed(parts.next()?);
        for part in parts {
            let joined = result.to_mut();
            joined.sig.push_str("||");
            joined.sig.push_str(&part.sig);
            joined.what.push_str("; ");
            joined.what.push_str(&part.what);
        }
        Some(result)
    }
}

enum Got {
    Fresh(Value),
    Missing,
    Skipped,
}

struct Fetcher<'a> {
    core: &'a Core,
    profile: &'a Profile,
    down: Option<String>,
    auth: bool,
}

impl Fetcher<'_> {
    fn get(&mut self, method: &str, path: &str) -> Got {
        if self.down.is_some() || self.auth {
            return Got::Skipped;
        }
        let r = self.core.request_for(self.profile, method, path, "", &CallOpts::default());
        if r.auth_required {
            self.auth = true;
            return Got::Skipped;
        }
        if r.ok && !r.from_cache {
            return match serde_json::from_str::<Value>(&r.body) {
                Ok(v) => Got::Fresh(v),
                Err(_) => {
                    self.down = Some(format!("unreadable answer from {path}"));
                    Got::Skipped
                }
            };
        }
        if !r.offline && (400..500).contains(&r.status) {
            return Got::Missing;
        }
        self.down = Some(if r.error.is_empty() { "offline".into() } else { r.error });
        Got::Skipped
    }
}

fn sync_profile(cx: &Cx, p: &Profile) -> (Vec<Value>, Option<String>) {
    let path = cx.core.sync_dir().join(format!("{}.json", p.id));
    let mut snap = Snapshot::load(&path);
    let mut out = Vec::new();
    let finish = |snap: Snapshot, out: Vec<Value>, error: Option<String>| {
        match cx.core.with_current_profile(p, || snap.save(&path)) {
            None => (Vec::new(), None),
            Some(Ok(())) => (out, error),
            Some(Err(e)) => (Vec::new(), Some(e)),
        }
    };
    let brief = cx.notify.briefing_due(cx.minutes) && snap.briefing_date != cx.today;
    let briefing_only = !cx.manual && !cx.notify.any();
    if briefing_only && !brief {
        return (out, None);
    }
    let auth_note = |snap: &mut Snapshot, out: &mut Vec<Value>| {
        if !snap.auth_notified {
            let text = cx.tf("sys.authText", &[("name", &p.name)]);
            let mut n = cx.note(p, "system", cx.t("sys.authTitle"), &[text], "#/ucty".into(), Signal::default());
            n["id"] = json!(format!("auth-{}", p.id));
            out.push(n);
            snap.auth_notified = true;
        }
    };
    if p.auth_required {
        auth_note(&mut snap, &mut out);
        return finish(snap, out, Some("authRequired".into()));
    }
    snap.auth_notified = false;

    let mut f = Fetcher { core: cx.core, profile: p, down: None, auth: false };
    let user = cx.core.cache_read(&p.id, "GET", canon::USER, "")
        .and_then(|hit| serde_json::from_str::<Value>(&hit.body).ok()).unwrap_or_default();
    let modules = canon::module_keys(&user);
    let has = |key: &str| modules.as_ref().is_none_or(|m| m.contains(key));
    let right = |module: &str, name: &str| {
        user["EnabledModules"].as_array().into_iter().flatten().any(|m| {
            text(m, "Module").trim().eq_ignore_ascii_case(module)
                && m["Rights"].as_array().into_iter().flatten().any(|r| r == name)
        })
    };
    let fetch = |key| cx.manual || cx.notify.on(key);
    let tomorrow = if brief { canon::add_days(&cx.today, 1) } else { None };
    let timetable_access = has(canon::MODULE_TIMETABLE);
    let mut lessons = None;
    if timetable_access {
        let monday = canon::monday_of(&cx.today).unwrap_or_else(|| cx.today.clone());
        let next = canon::add_days(&monday, 7).unwrap_or_else(|| monday.clone());
        let only_week = if briefing_only { tomorrow.as_deref().and_then(canon::monday_of) } else { None };
        let weeks: Vec<Value> = [monday, next]
            .iter()
            .filter(|m| only_week.as_ref().is_none_or(|week| week == *m))
            .filter_map(|m| match f.get("GET", &canon::timetable_actual(m)) {
                Got::Fresh(v) => Some(v),
                _ => None,
            })
            .collect();
        if !weeks.is_empty() {
            diff_timetable(cx, p, &mut snap, &weeks, &mut out);
            if let Some(date) = &tomorrow {
                lessons = weeks.iter().find_map(|week| briefing_lessons(cx, week, date));
            }
            if cx.notify.on("classification") {
                classification(cx, p, &mut snap, &weeks, &mut out);
            } else {
                snap.classification = None;
            }
        }
    } else {
        snap.timetable = None;
        snap.classification = None;
    }

    if fetch("marks") && has(canon::MODULE_MARKS) {
        match f.get("GET", canon::MARKS) {
            Got::Fresh(v) if v["Subjects"].is_array() => {
                marks(cx, p, &mut snap, &v, &mut out);
            }
            Got::Missing => snap.marks = None,
            _ => {}
        }
    } else {
        snap.marks = None;
    }

    if fetch("komens") && has(canon::MODULE_KOMENS) {
        f.get("GET", canon::KOMENS_UNREAD);
        let received = if modules.is_none() || right(canon::MODULE_KOMENS, "ShowReceivedMessages") {
            f.get("POST", canon::KOMENS_RECEIVED)
        } else { Got::Missing };
        let notice = if modules.is_none() || right(canon::MODULE_KOMENS, "ShowNoticeBoardMessages") {
            f.get("POST", canon::KOMENS_NOTICEBOARD)
        } else { Got::Missing };
        let mut found: Vec<Message> = Vec::new();
        let mut signal = Signal::default();
        for (got, slot, board) in
            [(received, &mut snap.komens_received, false), (notice, &mut snap.komens_noticeboard, true)]
        {
            match got {
                Got::Fresh(v) if v["Messages"].is_array() => {
                    let mut cur = BTreeMap::new();
                    for m in v["Messages"].as_array().unwrap() {
                        let id = text(m, "Id");
                        if id.is_empty() { continue; }
                        cur.insert(id.to_string(), String::new());
                        if slot.as_ref().is_some_and(|old| !old.contains_key(id)) && !cx.notify.muted_sender(&m["Sender"]) {
                            let title = text(m, "Title").trim();
                            signal.consider(&cx.notify, "komens", "", &school_id(&m["Sender"]["Id"]), None);
                            found.push(Message {
                                id: id.to_string(),
                                sender: text(&m["Sender"], "Name").trim().to_string(),
                                title: if title.is_empty() { shorten(&strip_html(text(m, "Text")), 80) } else { title.to_string() },
                                sent: text(m, "SentDate").to_string(),
                                board,
                            });
                        }
                    }
                    *slot = Some(cur);
                }
                Got::Missing => *slot = None,
                _ => {}
            }
        }
        if !found.is_empty() {
            found.sort_by(|a, b| a.sent.cmp(&b.sent));
            out.push(komens_note(cx, p, &found, signal));
        }
    } else {
        snap.komens_received = None;
        snap.komens_noticeboard = None;
    }

    let homework_access = has(canon::MODULE_HOMEWORKS);
    let mut fresh_tasks = false;
    let brief_ready = tomorrow.is_some() && (lessons.is_some() || !timetable_access);
    if (fetch("homework") || cx.notify.on("homeworkReminder") || brief_ready) && homework_access {
        let window = canon::homeworks(&cx.today);
        match f.get("GET", &window) {
            Got::Fresh(v) => fresh_tasks = homework(cx, p, &mut snap, &v, window, &mut out),
            Got::Missing => snap.tasks = None,
            Got::Skipped => {}
        }
    } else {
        snap.tasks = None;
    }
    if let Some(date) = tomorrow.filter(|_| brief_ready && (fresh_tasks || !homework_access)) {
        let mut lines = lessons.unwrap_or_default();
        if fresh_tasks {
            let mut due = Vec::new();
            let mut hidden = false;
            for task in snap.tasks.iter().flat_map(|tasks| tasks.values()).filter(|t| t.open && t.due == date) {
                if cx.notify.muted("homework", &task.subject_id) {
                    hidden = true;
                } else {
                    due.push(task.subject.as_str());
                }
            }
            if !hidden || !due.is_empty() {
                let names = if due.is_empty() { String::new() } else { format!(" ({})", shorten(&due.join(", "), 180)) };
                lines.insert(0, format!("{}: {}{names}", cx.t("brief.homework"), due.len()));
            }
        }
        if !lines.is_empty() {
            let title = cx.tf("brief.title", &[("day", &day_label(cx.lang, &date))]);
            out.push(cx.note(p, "tomorrowBriefing", title, &lines, "#/mods/tomorrowBriefing".into(), Signal::default()));
        }
        snap.briefing_date.clone_from(&cx.today);
    }
    if snap.tasks.is_none() || !cx.notify.on("homeworkReminder") {
        snap.homework_reminders = None;
    }

    if (fetch("events") || cx.notify.on("eventReminder")) && has(canon::MODULE_EVENTS) {
        let lists = [f.get("GET", canon::EVENTS), f.get("GET", canon::EVENTS_MY)];
        events(cx, p, &mut snap, &lists, &mut out);
    } else {
        snap.event_ids = None;
    }
    if snap.event_ids.is_none() || !cx.notify.on("eventReminder") {
        snap.event_reminders = None;
    }

    if fetch("measures") && right(canon::MODULE_MARKS, "ShowManners") {
        match f.get("GET", canon::MEASURES) {
            Got::Fresh(v) => measures(cx, p, &mut snap, &v, &mut out),
            Got::Missing => snap.measures = None,
            Got::Skipped => {}
        }
    } else {
        snap.measures = None;
    }
    if fetch("payments") && right(canon::MODULE_PAYMENTS, "RegularPaymentsEnabled")
        && matches!(p.user_type.as_str(), "student" | "parents" | "parent" | "controller")
        && p.api_version.as_deref().is_none_or(|v| crate::auth::version_at_least(v, "3.32.2"))
    {
        payments(cx, p, &mut snap, &mut f, &mut out);
    } else {
        snap.payments = None;
    }

    let error = if f.auth {
        auth_note(&mut snap, &mut out);
        Some("authRequired".to_string())
    } else if let Some(e) = f.down {
        snap.failures = snap.failures.saturating_add(1);
        if snap.failures >= FAIL_LIMIT && !snap.fail_notified {
            let text = cx.t("sys.failText");
            let mut n = cx.note(p, "system", cx.t("sys.failTitle"), &[text], "#/prehled".into(), Signal::default());
            n["id"] = json!(format!("sync-{}", p.id));
            out.push(n);
            snap.fail_notified = true;
        }
        Some(e)
    } else {
        snap.failures = 0;
        snap.fail_notified = false;
        snap.last_ok = Some(cx.ts);
        None
    };
    finish(snap, out, error)
}

fn diff_timetable(cx: &Cx, p: &Profile, snap: &mut Snapshot, weeks: &[Value], out: &mut Vec<Value>) {
    let mut entries = BTreeMap::new();
    let mut covered = BTreeSet::new();
    for week in weeks {
        timetable_entries(cx, &Week::new(week), &mut entries, &mut covered);
    }
    let Some(old) = snap.timetable.take() else {
        snap.timetable = Some(entries);
        return;
    };
    let mut lines: Vec<(String, i64, String)> = Vec::new();
    let mut signal = Signal::default();
    let prefix = |e: &TtEntry| {
        let day = day_label(&cx.lang, &e.date);
        if e.hour.is_empty() { day } else { format!("{day} {}", hour_label(&cx.lang, &e.hour)) }
    };
    for (key, e) in &entries {
        let Some(change) = e.visible(&cx.notify) else { continue };
        if old.get(key).and_then(|o| o.visible(&cx.notify)).is_none_or(|o| o.sig != change.sig) {
            e.signal(&cx.notify, &mut signal);
            lines.push((e.date.clone(), e.order, format!("{}: {}", prefix(e), change.what)));
        }
    }
    let mut next = entries;
    for (key, o) in old {
        if o.date < cx.today {
            continue;
        }
        if covered.contains(&o.date) {
            if next.get(&key).is_none_or(|n| n.visible(&cx.notify).is_none())
                && let Some(previous) = o.visible(&cx.notify)
            {
                o.signal(&cx.notify, &mut signal);
                let what = cx.tf("tt.reverted", &[("what", &previous.what)]);
                lines.push((o.date.clone(), o.order, format!("{}: {what}", prefix(&o))));
            }
        } else {
            next.entry(key).or_insert(o);
        }
    }
    snap.timetable = Some(next);
    if !cx.notify.on("timetable") || lines.is_empty() {
        return;
    }
    lines.sort();
    let route = format!("#/rozvrh?date={}", lines[0].0);
    let title = cx.t(if lines.len() == 1 { "tt.title1" } else { "tt.titleN" });
    let text: Vec<String> = lines.into_iter().map(|l| l.2).collect();
    out.push(cx.note(p, "timetable", title, &text, route, signal));
}

fn timetable_entries(cx: &Cx, w: &Week, entries: &mut BTreeMap<String, TtEntry>, covered: &mut BTreeSet<String>) {
    for day in w.days() {
        let Some(date) = day["Date"].as_str().and_then(|d| d.get(..10)).filter(|d| canon::parse_date(d).is_some())
        else {
            continue;
        };
        covered.insert(date.to_string());
        if date < cx.today.as_str() {
            continue;
        }
        let day_type = text(day, "DayType");
        if FREE_DAYS.contains(&day_type) {
            if day_type == "Weekend" && canon::weekday(date).is_some_and(|wd| wd >= 5) {
                continue;
            }
            let desc = text(day, "DayDescription").trim();
            let mut what = cx.t(&format!("day.{day_type}"));
            if !desc.is_empty() {
                what = format!("{what} ({desc})");
            }
            entries.insert(
                format!("{date}|day"),
                TtEntry {
                    date: date.into(), hour: String::new(), order: -1,
                    first: TtChange { sig: format!("{day_type}|{desc}"), what, subject_id: String::new(), teacher_id: String::new() },
                    rest: Vec::new(),
                },
            );
            continue;
        }
        let mut per_hour: BTreeMap<i64, Vec<(TtChange, i64)>> = BTreeMap::new();
        for atom in day["Atoms"].as_array().into_iter().flatten() {
            if let Some(piece) = atom_change(cx, w, atom) {
                per_hour.entry(atom["HourId"].as_i64().unwrap_or(-1)).or_default().push(piece);
            }
        }
        for (hid, mut pieces) in per_hour {
            pieces.sort();
            let hour = w.hour(hid).map(|h| h.caption.clone()).unwrap_or_else(|| hid.to_string());
            let order = pieces.iter().map(|p| p.1).min().unwrap_or(0);
            let mut parts = pieces.into_iter().map(|(part, _)| part);
            let first = parts.next().unwrap();
            let rest = parts.collect();
            entries.insert(format!("{date}|{hid}"), TtEntry { date: date.into(), hour, order, first, rest });
        }
    }
}

fn briefing_lessons(cx: &Cx, raw: &Value, date: &str) -> Option<Vec<String>> {
    let w = Week::new(raw);
    let Some(day) = w.days().find(|d| text(d, "Date").get(..10) == Some(date)) else {
        // Some schools return only Monday to Friday. Don't infer a day off from a missing week.
        if canon::weekday(date)? >= 5 {
            let monday = canon::monday_of(date)?;
            if w.days().any(|d| text(d, "Date").get(..10) == Some(monday.as_str())) {
                return Some(vec![cx.t("brief.noEntry")]);
            }
        }
        return None;
    };
    let kind = text(day, "DayType");
    if FREE_DAYS.contains(&kind) {
        let desc = text(day, "DayDescription").trim();
        let mut line = cx.t(&format!("day.{kind}"));
        if !desc.is_empty() { line.push_str(&format!(" ({desc})")); }
        return Some(vec![line]);
    }
    let atoms = day["Atoms"].as_array()?;
    if atoms.is_empty() {
        return Some(vec![cx.t("brief.free")]);
    }
    let mut lines = Vec::new();
    for atom in atoms {
        let hour = atom["HourId"].as_i64()?;
        let start = atom["Start"].as_i64().filter(|n| *n > 0).or_else(|| w.hour(hour).map(|h| h.start));
        let when = match start.filter(|n| (1..1440).contains(n)) {
            Some(n) => format!("{:02}:{:02}", n / 60, n % 60),
            None => hour_label(cx.lang, &w.hour(hour)?.caption),
        };
        let what = if let Some((change, _)) = atom_change(cx, &w, atom) {
            if cx.notify.muted("timetable", &change.subject_id) { continue; }
            change.what
        } else {
            let id = text(atom, "SubjectId");
            if cx.notify.muted("timetable", id) { continue; }
            let subject = w.subject_name(id, cx.subjects).unwrap_or_else(|| cx.t("tt.lesson"));
            let room = w.room_abbrev(text(atom, "RoomId"));
            if room.is_empty() { subject } else { format!("{subject} ({room})") }
        };
        lines.push((start.unwrap_or(0), w.hour_index(hour), format!("{when} {what}")));
    }
    lines.sort();
    Some(lines.into_iter().map(|(_, _, line)| line).collect())
}

fn atom_change(cx: &Cx, w: &Week, atom: &Value) -> Option<(TtChange, i64)> {
    let change = atom.get("Change").filter(|c| c.is_object());
    let released = text(atom, "LessonRelease").starts_with("Released");
    if change.is_none() && !released {
        return None;
    }
    let kind = change.map(|c| text(c, "ChangeType")).unwrap_or("");
    let desc = change.map(|c| text(c, "Description").trim()).unwrap_or("");
    let subject_id = text(atom, "SubjectId");
    let c = change.unwrap_or(&Value::Null);
    let change_id = text(&c["ChangeSubject"], "Id");
    let mut id = if subject_id.is_empty() { change_id } else { subject_id };
    let subject = w
        .subject_name(id, cx.subjects)
        .or_else(|| c["ChangeSubject"]["Name"].as_str().filter(|s| !s.is_empty()).map(String::from))
        .or_else(|| {
            if kind != "Removed" { return None; }
            let abbrev = removed_abbrev(desc)?;
            id = w.subjects.iter().find(|(_, (a, _))| *a == abbrev).map_or(id, |(id, _)| *id);
            Some(w.subject_name(id, cx.subjects).unwrap_or(abbrev))
        });
    let known = subject.is_some();
    let subject = subject.unwrap_or_else(|| cx.t("tt.lesson"));
    let teacher = w.teacher_abbrev(text(atom, "TeacherId"));
    let room = w.room_abbrev(text(atom, "RoomId"));
    let details = || {
        let parts: Vec<&str> = [teacher, room].into_iter().filter(|s| !s.is_empty()).collect();
        if parts.is_empty() { String::new() } else { format!(" ({})", parts.join(", ")) }
    };
    let with_desc = |base: String, extra: &str| if extra.is_empty() { base } else { format!("{base} ({extra})") };
    let s = [("subject", subject.as_str())];
    let what = match kind {
        "Removed" | "Canceled" => {
            let reason = change.map(|c| text(c, "TypeName").trim()).filter(|r| !r.is_empty()).unwrap_or(desc);
            let noise = known && reason.starts_with("Vyjmuto z rozvrhu");
            with_desc(cx.tf("tt.removed", &s), if noise { "" } else { reason })
        }
        "Absence" => with_desc(cx.tf("tt.absence", &s), desc),
        "Added" => cx.tf("tt.added", &s) + &details(),
        "Substitution" => cx.tf("tt.substitution", &s) + &details(),
        "RoomChanged" if !room.is_empty() => cx.tf("tt.room", &[("subject", &subject), ("room", room)]),
        "RoomChanged" => with_desc(cx.tf("tt.roomUnknown", &s), desc),
        "" | "NoChange" if released => cx.tf("tt.released", &s),
        _ if !desc.is_empty() => format!("{subject}: {desc}"),
        _ => cx.tf("tt.other", &s),
    };
    let sig = [
        kind,
        if released { "released" } else { "" },
        subject_id,
        text(atom, "TeacherId"),
        text(atom, "RoomId"),
        desc,
        text(c, "Time"),
        change_id,
    ]
    .join("|");
    let start = atom["Start"].as_i64().unwrap_or(0);
    Some((TtChange { sig, what, subject_id: id.to_string(), teacher_id: school_id(&atom["TeacherId"]).into_owned() }, start))
}

fn marks(cx: &Cx, p: &Profile, snap: &mut Snapshot, v: &Value, out: &mut Vec<Value>) {
    let mut cur = BTreeMap::new();
    let mut info = HashMap::new();
    for subj in v["Subjects"].as_array().into_iter().flatten() {
        for m in subj["Marks"].as_array().into_iter().flatten() {
            let id = text(m, "Id");
            if id.is_empty() { continue; }
            cur.insert(id.to_string(), text(m, "EditDate").to_string());
            if snap.marks.is_none() { continue; }
            let mut subject = school_id(&subj["Subject"]["Id"]);
            if subject.is_empty() { subject = school_id(&m["SubjectId"]); }
            if !cx.notify.muted("marks", &subject) { info.insert(id, (subj, subject, m)); }
        }
    }
    let Some(old) = snap.marks.replace(cur) else { return };
    let mut found = changed_ids(&old, snap.marks.as_ref().unwrap());
    found.retain(|(id, _)| info.contains_key(id.as_str()));
    if found.is_empty() { return; }
    let title = if found.iter().all(|(_, edited)| *edited) {
        cx.t("marks.changed")
    } else if found.len() == 1 {
        cx.t("marks.title1")
    } else {
        cx.t("marks.titleN")
    };
    let mut signal = Signal::default();
    let mut lines = Vec::with_capacity(found.len());
    for (id, _) in &found {
        let &(subj, ref subject, m) = &info[id.as_str()];
        let s = &subj["Subject"];
        let name = nick(cx.subjects, subject)
            .or_else(|| [text(s, "Name"), text(s, "Abbrev")].into_iter().find(|x| !x.is_empty()).map(String::from))
            .unwrap_or_default();
        let points = m["IsPoints"].as_bool().unwrap_or_else(|| subj["PointsOnly"] == true || !text(m, "PointsText").trim().is_empty());
        if !cx.notify.signals.is_empty() {
            let grade = if cx.notify.hide_grades { None } else {
                numeric_grade(text(m, if points { "CalculatedMarkText" } else { "MarkText" }))
            };
            signal.consider(&cx.notify, "marks", subject, &school_id(&m["TeacherId"]), grade);
        }
        // Redact before expanding either template: the title can contain {body} too.
        if cx.notify.hide_grades {
            lines.push(if name.is_empty() { cx.t("private") } else { name });
            continue;
        }
        let mark = [if points { text(m, "PointsText") } else { "" }, text(m, "MarkText"), text(m, "PointsText")]
            .into_iter().find(|x| !x.trim().is_empty()).unwrap_or("?").trim();
        let mut extra = Vec::new();
        if let Some(c) = [text(m, "Caption"), text(m, "Theme")].into_iter().find(|x| !x.trim().is_empty()) {
            extra.push(c.trim().to_string());
        }
        if let Some(w) = m["Weight"].as_i64().filter(|w| *w > 0 && !points) {
            extra.push(cx.tf("marks.weight", &[("weight", &w.to_string())]));
        }
        lines.push(if extra.is_empty() { format!("{name}: {mark}") } else { format!("{name}: {mark} ({})", extra.join(", ")) });
    }
    let route = if found.len() == 1 {
        format!("#/znamky?mark={}", canon::encode_component(&found[0].0))
    } else { "#/znamky".into() };
    out.push(cx.note(p, "marks", title, &lines, route, signal));
}

/// ids that are new or whose value changed with the flag telling an edit apart
fn changed_ids(old: &BTreeMap<String, String>, cur: &BTreeMap<String, String>) -> Vec<(String, bool)> {
    let mut found: Vec<(String, bool, String)> = cur
        .iter()
        .filter_map(|(id, stamp)| match old.get(id) {
            None => Some((id.clone(), false, stamp.clone())),
            Some(prev) if !stamp.is_empty() && stamp > prev => Some((id.clone(), true, stamp.clone())),
            _ => None,
        })
        .collect();
    found.sort_by(|a, b| a.2.cmp(&b.2));
    found.into_iter().map(|(id, edited, _)| (id, edited)).collect()
}

struct Message {
    id: String,
    sender: String,
    title: String,
    sent: String,
    board: bool,
}

fn komens_note(cx: &Cx, p: &Profile, found: &[Message], signal: Signal) -> Value {
    let notice = cx.t("komens.notice");
    if let [m] = found {
        let title = if m.sender.is_empty() { cx.t("komens.title1") } else { m.sender.clone() };
        let text = if m.board { format!("{notice}: {}", m.title) } else { m.title.clone() };
        let route = format!(
            "#/komens/{}/{}",
            if m.board { "nastenka" } else { "prijate" },
            canon::encode_component(&m.id)
        );
        return cx.note(p, "komens", title, &[text], route, signal);
    }
    let lines: Vec<String> = found
        .iter()
        .map(|m| {
            let head = match (m.board, m.sender.is_empty()) {
                (true, true) => notice.clone(),
                (true, false) => format!("{notice}, {}", m.sender),
                (false, _) => m.sender.clone(),
            };
            if head.is_empty() { m.title.clone() } else { format!("{head}: {}", m.title) }
        })
        .collect();
    let route = if found.iter().any(|m| !m.board) { "#/komens/prijate" } else { "#/komens/nastenka" };
    cx.note(p, "komens", cx.t("komens.titleN"), &lines, route.into(), signal)
}

// Group one alert per feed and profile. Only a single result can target an individual item.
#[derive(Default)]
struct Changes {
    rows: Vec<(&'static str, String, String)>,
    signal: Signal,
}

impl Changes {
    fn add(&mut self, kind: &'static str, line: String, route: String) {
        self.rows.push((kind, line, route));
    }

    fn emit(mut self, cx: &Cx, p: &Profile, out: &mut Vec<Value>, channel: &str, title: &str, route: &str) {
        if self.rows.is_empty() || !cx.notify.on(channel) {
            return;
        }
        let (heading, target) = match self.rows.as_slice() {
            [(kind, _, target)] => (cx.t(kind), target.as_str()),
            _ => (cx.t(title), route),
        };
        let mixed = self.rows.iter().any(|r| r.0 != self.rows[0].0);
        let lines: Vec<_> = self.rows.iter().map(|(kind, line, _)| {
            if mixed { format!("{}: {line}", cx.t(kind)) } else { line.clone() }
        }).collect();
        self.signal.consider(&cx.notify, channel, "", "", None);
        out.push(cx.note(p, channel, heading, &lines, target.to_string(), self.signal));
    }
}

fn homework(cx: &Cx, p: &Profile, snap: &mut Snapshot, v: &Value, window: String, out: &mut Vec<Value>) -> bool {
    let Some(list) = v["Homeworks"].as_array() else { return false };
    let mut tasks = BTreeMap::new();
    for h in list {
        let id = text(h, "ID");
        let s = &h["Subject"];
        let due = h["DateEnd"].as_str().filter(|d| !d.is_empty()).unwrap_or_else(|| text(h, "DateControl"));
        if id.is_empty() || canon::parse_date(due).is_none() {
            return false;
        }
        let subject = nick(cx.subjects, text(s, "Id"))
            .or_else(|| [text(s, "Name"), text(s, "Abbrev")].into_iter().find(|x| !x.is_empty()).map(String::from))
            .unwrap_or_else(|| cx.t("tt.lesson"));
        let signature = sha256_hex(&serde_json::to_vec(&(
            &h["Content"], &h["Notice"], &h["Attachments"], text(s, "Id"), due,
        )).expect("JSON fields"));
        let open = !["Done", "Closed", "Finished"].iter().any(|k| h[*k] == true);
        tasks.insert(id.to_string(), Task {
            signature, subject, subject_id: school_id(&s["Id"]).into_owned(), teacher_id: school_id(&h["Teacher"]["Id"]).into_owned(),
            due: due[..10].to_string(), open,
        });
    }
    let mut updates = Changes::default();
    let mut reminders = Changes::default();
    let mut seen = BTreeSet::new();
    let tomorrow = canon::add_days(&cx.today, 1).unwrap();
    let line = |task: &Task| cx.tf("hw.line", &[("subject", &task.subject), ("date", &day_label(cx.lang, &task.due))]);
    // The July change of the school-year query is not a mass cancellation.
    let baseline = snap.tasks.as_ref().filter(|_| snap.homework_window == window);
    let remind = cx.notify.on("homeworkReminder") && cx.minutes >= 18 * 60;
    for (id, task) in &tasks {
        let route = || format!("#/ukoly?id={}", canon::encode_component(id));
        let change = baseline.and_then(|old| match old.get(id) {
            None => Some("hw.title1"),
            Some(prev) if prev.signature != task.signature => Some("hw.changed"),
            _ => None,
        });
        let muted = cx.notify.muted("homework", &task.subject_id);
        if let Some(kind) = change.filter(|_| !muted && cx.notify.on("homework")) {
            updates.signal.consider(&cx.notify, "homework", &task.subject_id, &task.teacher_id, None);
            updates.add(kind, line(task), route());
        }
        if remind && task.open && task.due == tomorrow {
            let key = format!("{}|{id}", task.due);
            if !muted && baseline.is_some() && snap.homework_reminders.as_ref().is_some_and(|s| !s.contains(&key))
                && (change.is_none() || !cx.notify.on("homework"))
            {
                reminders.signal.consider(&cx.notify, "homeworkReminder", &task.subject_id, &task.teacher_id, None);
                reminders.add("hw.reminder", line(task), route());
            }
            seen.insert(key);
        }
    }
    if let Some(old) = baseline.filter(|_| cx.notify.on("homework")) {
        for (id, task) in old {
            if task.open && task.due >= cx.today && !tasks.contains_key(id) && !cx.notify.muted("homework", &task.subject_id) {
                updates.signal.consider(&cx.notify, "homework", &task.subject_id, &task.teacher_id, None);
                updates.add("hw.cancelled", line(task), "#/ukoly".into());
            }
        }
    }
    snap.tasks = Some(tasks);
    snap.homework_window = window;
    snap.homework_reminders = Some(seen);
    let title = if updates.rows.iter().all(|r| r.0 == "hw.title1") { "hw.titleN" } else { "hw.changes" };
    updates.emit(cx, p, out, "homework", title, "#/ukoly");
    reminders.emit(cx, p, out, "homeworkReminder", "hw.reminder", "#/ukoly");
    true
}

fn day_minutes(date: &str) -> Option<i64> {
    let (year, month, day) = canon::parse_date(date)?;
    Some(canon::days_from_civil(year, month, day) * 1440)
}

// Dates without a time (and all-day events) stay on the school's calendar day.
fn event_start(time: &Value) -> Option<Now> {
    let start = text(time, "StartTime");
    if time["WholeDay"] == true {
        return resolve_now(Some(start.get(..10)?)).ok();
    }
    let clock = settings::minutes(start.get(11..16)?)?;
    let offset = if start.ends_with('Z') {
        0
    } else {
        let zone = start.get(start.len().checked_sub(6)?..)?;
        let sign = match zone.as_bytes()[0] { b'+' => 1, b'-' => -1, _ => return None };
        sign * settings::minutes(&zone[1..])?
    };
    let utc = day_minutes(start)? + clock - offset;
    resolve_now(Some(&crate::local_datetime(utc * 60_000))).ok()
}

fn events(cx: &Cx, p: &Profile, snap: &mut Snapshot, lists: &[Got; 2], out: &mut Vec<Value>) {
    let sources = lists.each_ref().map(|g| matches!(g, Got::Fresh(_)));
    let baseline = sources != snap.event_sources || snap.event_ids.is_none();
    let mut ids = BTreeSet::new();
    let mut seen = BTreeSet::new();
    let mut updates = Changes::default();
    let mut reminders = Changes::default();
    let now = day_minutes(&cx.today).unwrap() + cx.minutes;
    let lead = cx.notify.get("eventHours").as_i64().unwrap_or(12) * 60;
    for list in lists {
        let items = match list {
            Got::Fresh(v) => &v["Events"],
            Got::Skipped => return,
            Got::Missing => continue,
        };
        let Some(items) = items.as_array() else { return };
        for e in items {
            let id = text(e, "Id");
            if id.is_empty() { return; }
            let title = text(e, "Title");
            let route = || format!("#/akce?id={}", canon::encode_component(id));
            let new = !baseline && snap.event_ids.as_ref().is_some_and(|old| !old.contains(id));
            if ids.insert(id.to_string()) && new && cx.notify.on("events") {
                let date = text(&e["Times"][0], "StartTime").get(..10).unwrap_or("");
                let line = if date.is_empty() { title.to_string() } else { format!("{title}, {}", day_label(cx.lang, date)) };
                updates.add("ev.title1", line, route());
            }
            if !cx.notify.on("eventReminder") { continue; }
            for time in e["Times"].as_array().into_iter().flatten() {
                let Some(start) = event_start(time) else { continue };
                let delta = day_minutes(&start.date).unwrap() + start.minutes - now;
                if !(1..=lead).contains(&delta) { continue; }
                let key = format!("{}|{id}", start.stamp());
                if !baseline && !(new && cx.notify.on("events"))
                    && snap.event_reminders.as_ref().is_some_and(|s| !s.contains(&key))
                    && !seen.contains(&key)
                {
                    let mut line = format!("{title}, {}", day_label(cx.lang, &start.date));
                    if time["WholeDay"] != true {
                        line.push_str(&format!(" {:02}:{:02}", start.minutes / 60, start.minutes % 60));
                    }
                    reminders.add("ev.reminder", line, route());
                }
                seen.insert(key);
            }
        }
    }
    snap.event_sources = sources;
    snap.event_ids = Some(ids);
    snap.event_reminders = Some(seen);
    updates.emit(cx, p, out, "events", "ev.titleN", "#/akce");
    reminders.emit(cx, p, out, "eventReminder", "ev.reminder", "#/akce");
}

fn classification(cx: &Cx, p: &Profile, snap: &mut Snapshot, weeks: &[Value], out: &mut Vec<Value>) {
    let mut seen = BTreeSet::new();
    let mut reminders = Changes::default();
    let now = day_minutes(&cx.today).unwrap() + cx.minutes;
    for raw in weeks {
        let w = Week::new(raw);
        for day in w.days() {
            let Some(date) = text(day, "Date").get(..10) else { continue };
            let Some(midnight) = day_minutes(date) else { continue };
            if FREE_DAYS.contains(&text(day, "DayType")) { continue; }
            for atom in day["Atoms"].as_array().into_iter().flatten() {
                let planned = &atom["PlannedClasification"];
                if !planned.is_object() || matches!(text(&atom["Change"], "ChangeType"), "Removed" | "Canceled")
                    || text(atom, "LessonRelease").starts_with("Released") { continue; }
                let Some(hour) = atom["HourId"].as_i64() else { continue };
                let Some(start) = atom["Start"].as_i64().filter(|s| *s > 0).or_else(|| w.hour(hour).map(|h| h.start))
                    else { continue };
                if !(1..1440).contains(&start) || !(1..=1440).contains(&(midnight + start - now)) { continue; }
                let id = text(atom, "SubjectId");
                let key = format!("{date}|{hour}|{id}");
                if !cx.notify.muted("timetable", id)
                    && snap.classification.as_ref().is_some_and(|s| !s.contains(&key)) && !seen.contains(&key)
                {
                    let subject = w.subject_name(id, cx.subjects).unwrap_or_else(|| cx.t("tt.lesson"));
                    let mut line = format!("{subject}, {} {:02}:{:02}", day_label(cx.lang, date), start / 60, start % 60);
                    let desc = strip_html(text(planned, "Description"));
                    if !desc.is_empty() { line.push_str(&format!(": {}", shorten(&desc, 100))); }
                    reminders.signal.consider(&cx.notify, "classification", id, &school_id(&atom["TeacherId"]), None);
                    reminders.add("classification", line, format!("#/rozvrh?date={date}&view=day"));
                }
                seen.insert(key);
            }
        }
    }
    // A missing second week must not clear reminders already consumed for Monday.
    if let Some(old) = &snap.classification {
        seen.extend(old.iter().filter(|key| key.as_str() >= cx.today.as_str()).cloned());
    }
    snap.classification = Some(seen);
    let route = reminders.rows.first().map(|r| r.2.clone()).unwrap_or_default();
    reminders.emit(cx, p, out, "classification", "classification", &route);
}

fn measures(cx: &Cx, p: &Profile, snap: &mut Snapshot, v: &Value, out: &mut Vec<Value>) {
    let Some(items) = v["PedagogicalMeasures"].as_array() else { return };
    // Measures have no entity ID. Match unchanged text first within a date/type group.
    let mut groups: BTreeMap<String, BTreeMap<String, &Value>> = BTreeMap::new();
    for item in items {
        let Some(date) = text(item, "Date").get(..10) else { return };
        let key = format!("{}|{}|{date}|{}", item["SchoolYear"], item["Semester"], text(item, "TypeId"));
        let sig = sha256_hex(&serde_json::to_vec(&(&item["TypeLabel"], &item["Text"])).expect("JSON fields"));
        groups.entry(key).or_default().insert(sig, item);
    }
    let mut cur = BTreeMap::new();
    let mut updates = Changes::default();
    for (key, group) in groups {
        if let Some(old) = &snap.measures {
            let prev = old.get(&key);
            let mut edits = prev.map_or(0, |set| set.iter().filter(|sig| !group.contains_key(*sig)).count());
            for (sig, item) in &group {
                if prev.is_some_and(|set| set.contains(sig)) { continue; }
                let kind = if edits > 0 { edits -= 1; "measure.changed" } else { "measure.new" };
                let label = text(item, "TypeLabel");
                let line = format!("{label}, {}", day_label(cx.lang, text(item, "Date")));
                updates.add(kind, line, "#/opatreni".into());
            }
        }
        cur.insert(key, group.into_keys().collect());
    }
    snap.measures = Some(cur);
    updates.emit(cx, p, out, "measures", "measures", "#/opatreni");
}

fn payments(cx: &Cx, p: &Profile, snap: &mut Snapshot, f: &mut Fetcher, out: &mut Vec<Value>) {
    let mut cur = BTreeMap::new();
    let mut updates = Changes::default();
    // Commit the whole list together. A failed page must not turn old payments into new ones.
    for page in 1..=64 {
        let v = match f.get("GET", &canon::regular_payments(page)) {
            Got::Fresh(v) => v,
            Got::Missing => {
                if page == 1 { snap.payments = None; }
                return;
            }
            Got::Skipped => return,
        };
        let Some(items) = v["Payments"].as_array() else { return };
        for item in items {
            let (Some(id), Some(amount), Some(original), Some(date)) = (
                item["PaymentId"].as_u64(), item["Amount"].as_f64(), item["OriginalAmount"].as_f64(),
                text(item, "DueDate").get(..10),
            ) else { return };
            let paid = text(item, "Status") == "Paid";
            let due = !paid && amount > 0.0 && date <= cx.today.as_str();
            if cur.insert(id, Payment { amount, original, due, paid }).is_some() { return; }
            let Some(old) = &snap.payments else { continue };
            if paid || amount <= 0.0 { continue; }
            let kind = match old.get(&id) {
                None => "pay.new",
                Some(prev) if due && !prev.due => "pay.due",
                Some(prev) if prev.amount != amount || prev.original != original || prev.paid => "pay.changed",
                _ => continue,
            };
            let title = text(item, "Title");
            let line = format!("{title}: {amount:.2} CZK, {}", day_label(cx.lang, date));
            updates.add(kind, line, format!("#/platby/platba/{id}"));
        }
        if items.len() < canon::PAYMENT_PAGE_SIZE {
            snap.payments = Some(cur);
            updates.emit(cx, p, out, "payments", "payments", "#/platby?tab=pravidelne");
            return;
        }
    }
    f.down = Some("too many payment pages".into());
}

pub(crate) fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v.get(key).and_then(Value::as_str).unwrap_or("")
}

pub(crate) fn nick(subjects: &Value, id: &str) -> Option<String> {
    if id.is_empty() {
        return None;
    }
    subjects.get(id)?.get("nick")?.as_str().map(str::trim).filter(|s| !s.is_empty()).map(String::from)
}

pub(crate) fn shorten(s: &str, max: usize) -> String {
    if s.chars().count() <= max {
        return s.to_string();
    }
    let cut: String = s.chars().take(max.saturating_sub(1)).collect();
    format!("{}…", cut.trim_end())
}

/// "Vyjmuto z rozvrhu (NJ, name)" gives NJ
pub(crate) fn removed_abbrev(desc: &str) -> Option<String> {
    let inner = desc.rsplit_once('(')?.1;
    let abbrev = inner.split([',', ')']).next()?.trim();
    (!abbrev.is_empty() && abbrev.chars().count() <= 8).then(|| abbrev.to_string())
}

fn strip_html(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut in_tag = false;
    for c in html.chars() {
        match c {
            '<' => {
                in_tag = true;
                out.push(' ');
            }
            '>' if in_tag => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    let decoded = out
        .replace("&nbsp;", " ")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&amp;", "&");
    decoded.split_whitespace().collect::<Vec<_>>().join(" ")
}

pub(crate) struct Hour {
    pub id: i64,
    pub caption: String,
    pub begin: String,
    pub end: String,
    pub start: i64,
    pub duration: i64,
}

pub(crate) struct Week<'a> {
    raw: &'a Value,
    pub hours: Vec<Hour>,
    subjects: HashMap<&'a str, (&'a str, &'a str)>,
    teachers: HashMap<&'a str, (&'a str, &'a str)>,
    rooms: HashMap<&'a str, &'a str>,
}

impl<'a> Week<'a> {
    pub fn new(raw: &'a Value) -> Week<'a> {
        let list = |key: &str| raw[key].as_array().map(|a| a.as_slice()).unwrap_or(&[]);
        let hours = list("Hours")
            .iter()
            .filter_map(|h| {
                Some(Hour {
                    id: h["Id"].as_i64()?,
                    caption: text(h, "Caption").to_string(),
                    begin: text(h, "BeginTime").to_string(),
                    end: text(h, "EndTime").to_string(),
                    start: h["Start"].as_i64().unwrap_or(0),
                    duration: h["Duration"].as_i64().unwrap_or(0),
                })
            })
            .collect();
        let pairs = |key: &str| list(key).iter().map(|x| (text(x, "Id"), (text(x, "Abbrev"), text(x, "Name")))).collect();
        let abbrevs = |key: &str| list(key).iter().map(|x| (text(x, "Id"), text(x, "Abbrev"))).collect();
        Week { raw, hours, subjects: pairs("Subjects"), teachers: pairs("Teachers"), rooms: abbrevs("Rooms") }
    }

    pub fn days(&self) -> impl Iterator<Item = &'a Value> + use<'a> {
        self.raw["Days"].as_array().into_iter().flatten()
    }

    pub fn hour(&self, id: i64) -> Option<&Hour> {
        self.hours.iter().find(|h| h.id == id)
    }

    pub fn hour_index(&self, id: i64) -> usize {
        self.hours.iter().position(|h| h.id == id).unwrap_or(usize::MAX)
    }

    /// full subject name with the user nickname winning
    pub fn subject_name(&self, id: &str, nicks: &Value) -> Option<String> {
        nick(nicks, id).or_else(|| {
            let (abbrev, name) = self.subjects.get(id)?;
            [*name, *abbrev].into_iter().find(|s| !s.is_empty()).map(String::from)
        })
    }

    pub fn subject_abbrev(&self, id: &str, nicks: &Value) -> Option<String> {
        nick(nicks, id).or_else(|| {
            let (abbrev, name) = self.subjects.get(id)?;
            [*abbrev, *name].into_iter().find(|s| !s.is_empty()).map(String::from)
        })
    }

    pub fn subject_by_abbrev(&self, abbrev: &str, nicks: &Value) -> Option<String> {
        let id = self.subjects.iter().find(|(_, (a, _))| *a == abbrev).map(|(id, _)| *id)?;
        self.subject_name(id, nicks)
    }

    pub fn teacher_abbrev(&self, id: &str) -> &'a str {
        self.teachers.get(id).map(|t| t.0).unwrap_or("")
    }

    pub fn teacher_name(&self, id: &str) -> Option<&'a str> {
        let (abbrev, name) = self.teachers.get(id)?;
        [name.trim(), abbrev.trim()].into_iter().find(|s| !s.is_empty())
    }

    pub fn room_abbrev(&self, id: &str) -> &'a str {
        self.rooms.get(id).copied().unwrap_or("")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quiet_hours_are_half_open_and_allow_profile_overrides() {
        let config = json!({
            "notify": {"quiet": true, "quietFrom": "22:15", "quietTo": "07:00"},
            "notify.day": {"quietFrom": "06:00"},
            "notify.off": {"quiet": false},
            "notify.same": {"quietTo": "22:15"}
        });
        let night = Notify::new(&config, "default");
        assert!(!night.quiet(22 * 60 + 14));
        assert!(night.quiet(22 * 60 + 15));
        assert!(night.quiet(0));
        assert!(!night.quiet(7 * 60));
        let day = Notify::new(&config, "day");
        assert!(!day.quiet(0));
        assert!(day.quiet(6 * 60));
        assert!(!day.quiet(7 * 60));
        assert!(!Notify::new(&config, "off").quiet(0));
        assert!(!Notify::new(&config, "same").quiet(22 * 60 + 15));
        assert!(settings::validate("notify", &json!({"quietFrom":"24:00"})).is_err());
        assert!(settings::validate("notify", &json!({"eventHours":0})).is_err());
    }

    #[test]
    fn now_parsing() {
        let n = resolve_now(Some("2026-10-06T08:41:05")).unwrap();
        assert_eq!((n.date.as_str(), n.minutes), ("2026-10-06", 521));
        assert_eq!(n.stamp(), "2026-10-06T08:41:05");
        assert_eq!(resolve_now(Some("2026-10-06")).unwrap().minutes, 0);
        assert_eq!(resolve_now(Some("2026-10-06T08:41:05.123")).unwrap().minutes, 521);
        assert!(resolve_now(Some("2026-10-06T25:00:00")).is_err());
        assert!(resolve_now(Some("nonsense")).is_err());
        assert!(resolve_now(None).is_ok());
    }

    #[test]
    fn html_to_text() {
        assert_eq!(strip_html("<div>Ahoj&nbsp;<b>světe</b><br>x &amp; y</div>"), "Ahoj světe x & y");
        assert_eq!(shorten("abcdef", 4), "abc…");
        assert_eq!(removed_abbrev("Vyjmuto z rozvrhu (NJ, Novák)").as_deref(), Some("NJ"));
        assert_eq!(removed_abbrev("Přesun na 9.10."), None);
    }

    #[test]
    fn edits_count_only_when_newer() {
        let old: BTreeMap<String, String> = [("a".into(), "2026-09-01T10:00:00+02:00".into())].into();
        let cur: BTreeMap<String, String> =
            [("a".into(), "2026-09-02T10:00:00+02:00".into()), ("b".into(), "2026-09-01T09:00:00+02:00".into())].into();
        assert_eq!(changed_ids(&old, &cur), vec![("b".to_string(), false), ("a".to_string(), true)]);
        assert!(changed_ids(&cur, &cur).is_empty());
    }
}
