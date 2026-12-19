use std::path::Path;

use serde_json::{Map, Value, json};

use crate::cache::write_atomic;

pub const LANGUAGES: &[&str] = &["cs", "en", "uk", "vi"];
pub const SYNC_MINUTES: &[u64] = &[15, 30, 60];
pub const NOTIFY_KINDS: &[&str] = &[
    "timetable", "marks", "komens", "homework", "events",
    "classification", "measures", "payments", "homeworkReminder", "eventReminder",
];

pub fn defaults() -> Value {
    json!({
        "theme": "bakalari-dark",
        "customThemes": {},
        "customCss": "",
        "font": "Source Sans 3",
        "fontScale": 1.0,
        "language": "en",
        "notify": {
            "timetable": true, "marks": true, "komens": true, "homework": true, "events": false,
            "classification": false, "measures": false, "payments": false,
            "homeworkReminder": false, "eventReminder": false, "eventHours": 12,
            "quiet": false, "quietFrom": "22:00", "quietTo": "07:00"
        },
        "syncMinutes": 30,
        "subjects": {},
        "startScreen": "#/prehled",
        "timetableView": "week",
        "home.today": true,
    })
}

pub fn load(path: &Path) -> Map<String, Value> {
    std::fs::read(path)
        .ok()
        .and_then(|b| serde_json::from_slice::<Value>(&b).ok())
        .and_then(|v| match v {
            Value::Object(m) => Some(m),
            _ => None,
        })
        .unwrap_or_default()
}

pub fn save(path: &Path, stored: &Map<String, Value>) -> Result<(), String> {
    let bytes = serde_json::to_vec_pretty(stored).map_err(|e| e.to_string())?;
    write_atomic(path, &bytes).map_err(|e| format!("cannot save settings: {e}"))
}

pub fn merged(stored: &Map<String, Value>) -> Value {
    let mut out = defaults();
    let obj = out.as_object_mut().expect("defaults is an object");
    for (k, v) in stored {
        // sync and widgets don't need a copy of every profile's archive
        if crate::private_owner(k).is_some_and(|owner| !owner.is_empty()) { continue; }
        if k == "notify" {
            if let (Some(Value::Object(base)), Value::Object(over)) = (obj.get_mut("notify"), v) {
                for (nk, nv) in over {
                    base.insert(nk.clone(), nv.clone());
                }
                continue;
            }
        }
        obj.insert(k.clone(), v.clone());
    }
    out
}

pub(crate) fn minutes(clock: &str) -> Option<i64> {
    let (h, m) = clock.split_once(':')?;
    if h.len() != 2 || m.len() != 2 || !h.bytes().chain(m.bytes()).all(|b| b.is_ascii_digit()) {
        return None;
    }
    let h = h.parse::<i64>().ok()?;
    let m = m.parse::<i64>().ok()?;
    (h < 24 && m < 60).then_some(h * 60 + m)
}

fn valid_notify(value: &Value) -> bool {
    value.as_object().is_some_and(|m| m.iter().all(|(k, v)| match k.as_str() {
        "quietFrom" | "quietTo" => v.as_str().and_then(minutes).is_some(),
        "quiet" => v.is_boolean(),
        "eventHours" => v.as_i64().is_some_and(|h| (1..=24).contains(&h)),
        key => NOTIFY_KINDS.contains(&key) && v.is_boolean(),
    }))
}

pub fn validate(key: &str, value: &Value) -> Result<(), String> {
    if key.is_empty() || key.len() > 128 || key.chars().any(|c| c.is_control()) {
        return Err("bad setting key".into());
    }
    if value.is_null() {
        return Ok(());
    }
    let ok = match key {
        "theme" | "font" | "startScreen" | "customCss" => value.is_string(),
        "customThemes" | "subjects" => value.is_object(),
        "fontScale" => value.as_f64().is_some_and(|f| (0.5..=3.0).contains(&f)),
        "language" => value.as_str().is_some_and(|l| LANGUAGES.contains(&l)),
        "syncMinutes" => value.as_u64().is_some_and(|m| SYNC_MINUTES.contains(&m)),
        "timetableView" => matches!(value.as_str(), Some("week" | "day")),
        "home.today" => value.is_boolean(),
        k if k.starts_with("pluginData.") => k["pluginData.".len()..].rsplit_once('.').is_some_and(|(name, pid)| {
            !name.is_empty() && name.bytes().all(|b| b.is_ascii_alphanumeric()) && crate::accounts::is_profile_id(pid)
        }),
        k if k.starts_with("mod.dashboard.") => {
            crate::accounts::is_profile_id(&k["mod.dashboard.".len()..]) && value.is_boolean()
        }
        k if k.starts_with("mod.layout.") => {
            crate::accounts::is_profile_id(&k["mod.layout.".len()..])
                && ["order", "hidden"].iter().all(|key| {
                    value[*key].as_array().is_some_and(|ids| ids.iter().all(Value::is_string))
                })
        }
        k if k.starts_with("mod.") => value.is_boolean(),
        "notify" => valid_notify(value),
        k if k.starts_with("notify.") => crate::accounts::is_profile_id(&k[7..]) && valid_notify(value),
        _ => true,
    };
    if !ok {
        return Err(format!("bad value for {key}"));
    }
    Ok(())
}
