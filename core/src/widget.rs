use serde_json::{Value, json};

use crate::i18n::{day_label, short_date, t, tf};
use crate::sync::{FREE_DAYS, Hour, Now, Week, removed_abbrev, resolve_now, text};
use crate::{Core, canon, http};

pub fn build(core: &Core, now: Option<&str>) -> Value {
    build_for(core, now, None)
}

pub fn build_for(core: &Core, now: Option<&str>, pid: Option<&str>) -> Value {
    let settings = core.settings();
    let lang = settings["language"].as_str().unwrap_or("en");
    let now = resolve_now(now).or_else(|_| resolve_now(None)).unwrap_or_else(|_| fallback_now());
    // Only persisted accounts may supply data to the launcher, even during a guest session.
    let profile = {
        let accounts = core.accounts();
        pid.or(accounts.active.as_deref())
            .and_then(|id| accounts.profiles.iter().find(|p| p.id == id))
            .map(|p| (p.id.clone(), p.name.clone(), p.auth_required))
    };
    let Some((id, name, auth_required)) = profile else {
        return json!({
            "title": day_title(lang, &now.date),
            "subtitle": "",
            "refresh": t(lang, "w.refresh"),
            "rows": [],
            "route": "#/rozvrh",
            "empty": t(lang, "w.noProfile"),
            "missingProfile": pid.is_some()
        });
    };
    let mut out = schedule(core, &now, &id, lang, &settings["subjects"]);
    out["pid"] = Value::String(id);
    out["profileName"] = Value::String(name);
    if auth_required {
        out["subtitle"] = Value::String(t(lang, "sys.authTitle"));
        out["authRequired"] = Value::Bool(true);
    }
    out
}

fn schedule(core: &Core, now: &Now, pid: &str, lang: &str, subjects: &Value) -> Value {
    let today_title = day_title(lang, &now.date);
    let offline = http::is_offline() || crate::sync::failures(core, pid) > 0;
    let empty = |title: String, subtitle: String, key: &str, synced: i64| {
        json!({
            "title": title,
            "subtitle": subtitle,
            "refresh": t(lang, "w.refresh"),
            "rows": [],
            "route": "#/rozvrh",
            "empty": t(lang, key),
            "synced": synced,
            "offline": offline,
        })
    };
    let monday = canon::monday_of(&now.date).unwrap_or_else(|| now.date.clone());
    let next = canon::add_days(&monday, 7).unwrap_or_else(|| monday.clone());
    let mut invalid = false;
    let weeks: Vec<(Value, i64)> = [&monday, &next]
        .into_iter()
        .map(|m| {
            core.cache_read(pid, "GET", &canon::timetable_actual(m), "")
                .filter(|e| (200..300).contains(&e.status))
                .and_then(|e| match serde_json::from_str::<Value>(&e.body) {
                    Ok(v) if v["Days"].is_array() => Some((v, e.ts)),
                    _ => {
                        invalid = true;
                        None
                    }
                })
        })
        .map(|w| w.unwrap_or((Value::Null, 0)))
        .collect();
    let have_next = !weeks[1].0.is_null();
    if weeks.iter().all(|(v, _)| v.is_null()) {
        let mut out = empty(today_title, String::new(), "w.notLoaded", 0);
        out["invalid"] = Value::Bool(invalid);
        return out;
    }
    let freshness = |ts: i64| {
        if ts <= 0 {
            return String::new();
        }
        let local = crate::local_datetime(ts);
        let clock = clock_of(&local);
        let time = if local.get(..10) == Some(now.date.as_str()) {
            clock
        } else {
            format!("{} {clock}", short_date(lang, &local).to_lowercase())
        };
        tf(lang, if offline { "w.offline" } else { "w.updated" }, &[("time", &time)])
    };

    let parsed: Vec<(Week, i64)> = weeks.iter().filter(|(v, _)| !v.is_null()).map(|(v, ts)| (Week::new(v), *ts)).collect();
    let mut target = None;
    let mut earliest: Option<&str> = None;
    for (week, ts) in &parsed {
        for day in week.days() {
            let Some(date) = day["Date"].as_str().and_then(|d| d.get(..10)) else { continue };
            if date < now.date.as_str() || earliest.is_some_and(|d| d <= date)
                || canon::parse_date(date).is_none() || FREE_DAYS.contains(&text(day, "DayType")) {
                continue;
            }
            let atoms = day["Atoms"].as_array().map(|a| a.as_slice()).unwrap_or(&[]);
            if atoms.is_empty() {
                continue;
            }
            if date > now.date.as_str() || now.minutes < end_of_day(week, atoms) {
                target = Some((week, atoms, date, *ts));
                earliest = Some(date);
            }
        }
    }
    let Some((week, atoms, date, ts)) = target else {
        let newest = parsed.iter().map(|(_, ts)| *ts).max().unwrap_or(0);
        let mut out = empty(today_title, freshness(newest), if have_next { "w.noLessons" } else { "w.notLoaded" }, newest);
        out["invalid"] = Value::Bool(invalid);
        return out;
    };

    let today = date == now.date;
    let mut rows = Vec::with_capacity(atoms.len());
    let mut next_change = 1440;
    for (idx, atom) in atoms.iter().enumerate() {
        let (start, duration) = atom_span(atom, week);
        let mut item = row(lang, week, atom, subjects, today.then_some(now.minutes), start, duration);
        item["hourId"] = atom["HourId"].clone();
        item["atom"] = json!(idx);
        if today {
            for minute in [start, start + duration] {
                if minute > now.minutes {
                    next_change = next_change.min(minute);
                }
            }
        }
        rows.push(item);
    }
    // A gap is free only between known lessons, not across an unknown part of the day.
    let mut hours = week.hours.iter().filter(|h| atoms.iter().any(|a| hour_id(a) == h.id));
    if let Some(first) = hours.next() {
        let first = hour_start(first);
        let (lo, hi) = hours.fold((first, first), |(lo, hi), h| {
            let start = hour_start(h);
            (lo.min(start), hi.max(start))
        });
        for hour in &week.hours {
            let start = hour_start(hour);
            if start > lo && start < hi && !atoms.iter().any(|a| hour_id(a) == hour.id) {
                rows.push(json!({
                    "hour": hour.caption, "time": hhmm(start), "subject": t(lang, "w.free"),
                    "room": "", "state": "free", "now": false, "label": "", "note": "",
                }));
            }
        }
    }
    rows.sort_by(|a, b| {
        let a = text(a, "time");
        let b = text(b, "time");
        (a.is_empty(), a).cmp(&(b.is_empty(), b))
    });
    json!({
        "title": day_title(lang, date),
        "subtitle": freshness(ts),
        "refresh": t(lang, "w.refresh"),
        "rows": rows,
        "offline": offline,
        "stale": ts <= 0 || crate::local_datetime(ts).get(..10).is_some_and(|d| d < now.date.as_str()),
        "nextChange": next_change,
        "synced": ts,
        "route": format!("#/rozvrh?date={date}"),
        "empty": "",
    })
}

// cache only for the launcher provider
pub fn lessons(core: &Core, now: Option<&str>) -> Value {
    let now = resolve_now(now).or_else(|_| resolve_now(None)).unwrap_or_else(|_| fallback_now());
    let Some(pid) = core.accounts().active.clone() else {
        return json!({"rows": [], "synced": 0});
    };
    let settings = core.settings();
    let tomorrow = canon::add_days(&now.date, 1).unwrap_or_default();
    let mut rows = Vec::new();
    let mut synced: Option<i64> = None;
    for (label, date) in [("today", now.date.as_str()), ("tomorrow", tomorrow.as_str())] {
        let Some(entry) = canon::monday_of(date)
            .and_then(|m| core.cache_read(&pid, "GET", &canon::timetable_actual(&m), ""))
            .filter(|e| (200..300).contains(&e.status))
        else {
            continue;
        };
        let Ok(raw) = serde_json::from_str::<Value>(&entry.body) else {
            continue;
        };
        synced = Some(synced.map_or(entry.ts, |s| s.min(entry.ts)));
        let week = Week::new(&raw);
        let Some(day) = week.days().find(|d| d["Date"].as_str().and_then(|s| s.get(..10)) == Some(date)) else {
            continue;
        };
        if FREE_DAYS.contains(&text(day, "DayType")) {
            continue;
        }
        let mut found: Vec<(i64, Value)> = day["Atoms"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|a| lesson(&week, a, &settings["subjects"], label))
            .collect();
        found.sort_by_key(|(start, _)| *start);
        rows.extend(found.into_iter().map(|(_, row)| row));
    }
    json!({"rows": rows, "synced": synced.unwrap_or(0)})
}

fn lesson(week: &Week, atom: &Value, subjects: &Value, day: &str) -> Option<(i64, Value)> {
    let change = atom.get("Change").filter(|c| c.is_object());
    let kind = change.map(|c| text(c, "ChangeType")).unwrap_or("");
    if matches!(kind, "Removed" | "Canceled") || text(atom, "LessonRelease").starts_with("Released") {
        return None;
    }
    let (start, duration) = atom_span(atom, week);
    if start <= 0 || duration <= 0 {
        return None;
    }
    let swap = |key: &str| {
        change.and_then(|c| c["ChangeSubject"][key].as_str()).map(str::trim).filter(|s| !s.is_empty()).map(String::from)
    };
    let id = text(atom, "SubjectId");
    let subject = week.subject_name(id, subjects).or_else(|| swap("Name")).or_else(|| swap("Abbrev")).unwrap_or_default();
    let abbrev = week.subject_abbrev(id, subjects).or_else(|| swap("Abbrev")).or_else(|| swap("Name")).unwrap_or_default();
    Some((
        start,
        json!({
            "day": day,
            "start": hhmm(start),
            "end": hhmm(start + duration),
            "subject": subject.trim(),
            "abbrev": abbrev.trim(),
            "room": week.room_abbrev(text(atom, "RoomId")).trim(),
            "changed": !matches!(kind, "" | "NoChange"),
        }),
    ))
}

fn row(lang: &str, week: &Week, atom: &Value, subjects: &Value, minute: Option<i64>, start: i64, duration: i64) -> Value {
    let hour = week.hour(hour_id(atom));
    let change = atom.get("Change").filter(|c| c.is_object());
    let kind = change.map(|c| text(c, "ChangeType")).unwrap_or("");
    let desc = change.map(|c| text(c, "Description").trim()).unwrap_or("");
    let released = text(atom, "LessonRelease").starts_with("Released");
    let swap = |key: &str| {
        change.and_then(|c| c["ChangeSubject"][key].as_str()).map(str::trim).filter(|s| !s.is_empty()).map(String::from)
    };
    let subject = week
        .subject_name(text(atom, "SubjectId"), subjects)
        .or_else(|| swap("Name"))
        .or_else(|| swap("Abbrev"))
        .or_else(|| {
            let abbrev = removed_abbrev(desc).filter(|_| kind == "Removed")?;
            Some(week.subject_by_abbrev(&abbrev, subjects).unwrap_or(abbrev))
        });
    let known = subject.is_some();
    let room = week.room_abbrev(text(atom, "RoomId")).trim();
    let state = match kind {
        "Removed" | "Canceled" => "cancelled",
        "Added" => "added",
        "" | "NoChange" if released => "free",
        "" | "NoChange" => "normal",
        _ => "changed",
    };
    let (label, note) = match state {
        "cancelled" => {
            let reason = change.map(|c| text(c, "TypeName").trim()).filter(|r| !r.is_empty()).unwrap_or(desc);
            let noise = known && reason.starts_with("Vyjmuto z rozvrhu");
            (t(lang, "w.cancelled"), if noise { String::new() } else { lower_first(reason) })
        }
        "added" if desc.is_empty() || (known && desc.starts_with("Přidáno do rozvrhu")) => {
            (String::new(), t(lang, "w.added"))
        }
        "added" => (String::new(), lower_first(desc)),
        "free" => (String::new(), t(lang, "w.released")),
        "changed" => (String::new(), change_note(lang, week, atom, kind, desc, room)),
        _ => (String::new(), String::new()),
    };
    let live = !released && kind != "Absence" && start > 0
        && matches!(state, "normal" | "changed" | "added")
        && minute.is_some_and(|m| m >= start && m < start + duration);
    json!({
        "hour": hour.map(|h| h.caption.clone()).unwrap_or_default(),
        "time": if start > 0 { hhmm(start) } else { String::new() },
        "subject": subject.unwrap_or_else(|| t(lang, "tt.lesson")).to_lowercase(),
        "room": if state == "free" { "" } else { room },
        "state": state,
        "now": live,
        "label": label,
        "note": note,
    })
}

fn change_note(lang: &str, week: &Week, atom: &Value, kind: &str, desc: &str, room: &str) -> String {
    let school = |key: &str| if desc.is_empty() { t(lang, key) } else { lower_first(desc) };
    match kind {
        "RoomChanged" if !room.is_empty() => tf(lang, "w.room", &[("room", room)]),
        "RoomChanged" => school("w.roomUnknown"),
        "Substitution" => match week.teacher_name(text(atom, "TeacherId")) {
            Some(name) => tf(lang, "w.teacher", &[("teacher", name)]),
            None => school("w.teacherUnknown"),
        },
        _ => lower_first(desc),
    }
}

/// school text reads on after a label but acronyms stay
fn lower_first(s: &str) -> String {
    let mut chars = s.chars();
    let Some(first) = chars.next() else { return String::new() };
    if chars.clone().next().is_some_and(char::is_uppercase) {
        return s.to_string();
    }
    first.to_lowercase().chain(chars).collect()
}

fn day_title(lang: &str, date: &str) -> String {
    day_label(lang, date).to_lowercase()
}

fn hour_start(hour: &Hour) -> i64 {
    if hour.start > 0 { hour.start } else { clock_minutes(&hour.begin).unwrap_or(0) }
}

fn hour_id(atom: &Value) -> i64 {
    atom["HourId"].as_i64().unwrap_or(-1)
}

fn atom_span(atom: &Value, week: &Week) -> (i64, i64) {
    let hour = week.hour(hour_id(atom));
    let start = atom["Start"].as_i64().filter(|s| *s > 0).or_else(|| hour.map(hour_start)).unwrap_or(0);
    let duration = atom["Duration"].as_i64().filter(|d| *d > 0)
        .or_else(|| hour.map(|h| h.duration).filter(|d| *d > 0))
        .or_else(|| hour.and_then(|h| clock_minutes(&h.end)).map(|end| end - start))
        .unwrap_or(0);
    (start, duration)
}

/// minute the day is over counting only lessons that still take place
fn end_of_day(week: &Week, atoms: &[Value]) -> i64 {
    let ends = |all: bool| {
        atoms
            .iter()
            .filter(|a| {
                all || !matches!(a["Change"]["ChangeType"].as_str(), Some("Removed" | "Canceled"))
                    && !text(a, "LessonRelease").starts_with("Released")
            })
            .map(|a| {
                let (s, d) = atom_span(a, week);
                s + d
            })
            .max()
    };
    ends(false).or_else(|| ends(true)).unwrap_or(0)
}

fn hhmm(m: i64) -> String {
    format!("{:02}:{:02}", m / 60, m % 60)
}

fn clock_minutes(hm: &str) -> Option<i64> {
    let mut parts = hm.split(':');
    let h = parts.next()?.trim().parse::<u32>().ok()?;
    let m = parts.next()?.trim().parse::<u32>().ok()?;
    (h < 24 && m < 60).then_some((h * 60 + m) as i64)
}

fn clock_of(local: &str) -> String {
    let h: u32 = local.get(11..13).and_then(|s| s.parse().ok()).unwrap_or(0);
    format!("{h:02}:{}", local.get(14..16).unwrap_or("00"))
}

fn fallback_now() -> Now {
    resolve_now(Some("2000-01-01T00:00:00")).expect("constant parses")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clocks_and_titles() {
        assert_eq!(clock_of("2026-10-06T08:41:00"), "08:41");
        assert_eq!(clock_of("2026-10-06T13:05:00"), "13:05");
        assert_eq!(hhmm(480), "08:00");
        assert_eq!(hhmm(805), "13:25");
        assert_eq!(clock_minutes("8:05"), Some(485));
        assert_eq!(clock_minutes("08:05:00"), Some(485));
        assert_eq!(clock_minutes("08:65"), None);
        assert_eq!(clock_minutes("x"), None);
        assert_eq!(day_title("en", "2026-10-05"), "mon 5 oct");
        assert_eq!(day_title("cs", "2026-10-06"), "út 6. 10.");
    }

    #[test]
    fn school_text_after_a_label() {
        assert_eq!(lower_first("Exkurze třídy"), "exkurze třídy");
        assert_eq!(lower_first("Česká olympiáda"), "česká olympiáda");
        assert_eq!(lower_first("IT soutěž"), "IT soutěž");
        assert_eq!(lower_first("x"), "x");
        assert_eq!(lower_first(""), "");
    }
}
