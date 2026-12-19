use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use baka_core::canon;
use serde_json::{Value, json};

pub const MAP_FILE: &str = "fixtures.map.json";

type Map = BTreeMap<String, Value>;

#[derive(Default)]
pub struct Report {
    pub entries: usize,
    pub aliases: Vec<String>,
    pub skipped: Vec<String>,
}

impl Report {
    pub fn print(&self, path: &Path) {
        eprintln!("wrote {} ({} entries)", path.display(), self.entries);
        for a in &self.aliases {
            eprintln!("  alias {a}");
        }
        for s in &self.skipped {
            eprintln!("  skipped {s}");
        }
    }
}

/// base map plus one map per roles/<role> dir
pub fn build_all(fixtures: &Path, today: &str) -> Result<Vec<(PathBuf, Report)>, String> {
    let (base, report) = build(fixtures, today, None)?;
    let mut out = vec![(write(fixtures, &base, MAP_FILE)?, report)];
    let roles = fixtures.join("roles");
    if let Ok(entries) = std::fs::read_dir(&roles) {
        let mut dirs: Vec<PathBuf> = entries.flatten().map(|e| e.path()).filter(|p| p.is_dir()).collect();
        dirs.sort();
        for dir in dirs {
            if !dir.join("INDEX.md").is_file() && !dir.join("_manifest.json").is_file() {
                continue;
            }
            let (map, report) = build(&dir, today, Some(&base))?;
            out.push((write(&dir, &map, MAP_FILE)?, report));
        }
    }
    Ok(out)
}

/// role dirs also get the public entries of the base dir
pub fn build_one(dir: &Path, today: &str, base_dir: Option<&Path>, controller: bool) -> Result<(PathBuf, Report), String> {
    let base = match base_dir {
        Some(b) => Some(build(b, today, None)?.0),
        None => None,
    };
    let (mut map, report) = build(dir, today, base.as_ref())?;
    let name = if controller {
        let user = map.get_mut("GET /api/3/user").ok_or("missing synthetic parent user")?;
        let mut data = fixture_json(dir, user).ok_or("invalid synthetic parent user")?;
        if data["UserType"] != "parents" {
            return Err("controller needs a parent fixture".into());
        }
        data["UserType"] = json!("controller");
        data["UserTypeText"] = json!("Controller");
        *user = json!({"status": 200, "body": data.to_string()});
        "fixtures.controller.map.json"
    } else {
        MAP_FILE
    };
    Ok((write(dir, &map, name)?, report))
}

fn fixture_json(dir: &Path, entry: &Value) -> Option<Value> {
    let file = dir.join(entry["file"].as_str()?);
    serde_json::from_slice(&std::fs::read(file).ok()?).ok()
}

fn write(dir: &Path, map: &Map, name: &str) -> Result<PathBuf, String> {
    let path = dir.join(name);
    let bytes = serde_json::to_vec_pretty(map).map_err(|e| e.to_string())?;
    baka_core::cache::write_atomic(&path, &bytes).map_err(|e| format!("cannot write {}: {e}", path.display()))?;
    Ok(path)
}

fn build(dir: &Path, today: &str, base: Option<&Map>) -> Result<(Map, Report), String> {
    let mut map = Map::new();
    let mut report = Report::default();
    let manifest = from_manifest(dir, &mut map, &mut report)?;
    let index = from_index(dir, manifest.as_ref(), &mut map, &mut report)?;
    if manifest.is_none() && !index {
        return Err(format!("{} has neither _manifest.json nor INDEX.md", dir.display()));
    }
    if let Some(base) = base {
        for (key, entry) in base {
            let public = key == "GET /api" || key == "GET /api/3" || key.starts_with("GET /api/v1/");
            if public && !map.contains_key(key) {
                let mut entry = entry.clone();
                if let Some(file) = entry.get("file").and_then(Value::as_str) {
                    entry["file"] = json!(format!("../../{file}"));
                }
                map.insert(key.clone(), entry);
            }
        }
    }
    aliases(dir, &mut map, today, &mut report);
    report.entries = map.len();
    Ok((map, report))
}

/// returns the entry names it saw
fn from_manifest(dir: &Path, map: &mut Map, report: &mut Report) -> Result<Option<Vec<String>>, String> {
    let path = dir.join("_manifest.json");
    let raw = match std::fs::read(&path) {
        Ok(r) => r,
        Err(_) => return Ok(None),
    };
    let manifest: Value = serde_json::from_slice(&raw).map_err(|e| format!("bad {}: {e}", path.display()))?;
    let Some(entries) = manifest.get("entries").and_then(Value::as_object) else {
        return Err(format!("{} has no entries object", path.display()));
    };
    for (name, e) in entries {
        let method = e.get("method").and_then(Value::as_str).unwrap_or("GET").to_ascii_uppercase();
        let url = e.get("url").and_then(Value::as_str).unwrap_or("");
        let Some(path) = request_path(url) else {
            report.skipped.push(format!("{name}: {method} {url} (placeholder or not an api path)"));
            continue;
        };
        let file = format!("{name}.json");
        if !dir.join(&file).is_file() {
            report.skipped.push(format!("{name}: {file} is missing"));
            continue;
        }
        let status = e.get("status").and_then(Value::as_u64).unwrap_or(200);
        let content_type = e.get("content_type").and_then(Value::as_str).unwrap_or("");
        map.insert(format!("{method} {path}"), entry(dir, &file, status, content_type));
    }
    Ok(Some(entries.keys().cloned().collect()))
}

/// rows like | `file.json` | `POST /api/3/x (empty body)` | 200 | ... |
fn from_index(dir: &Path, known: Option<&Vec<String>>, map: &mut Map, report: &mut Report) -> Result<bool, String> {
    let path = dir.join("INDEX.md");
    let text = match std::fs::read_to_string(&path) {
        Ok(t) => t,
        Err(_) => return Ok(false),
    };
    for line in text.lines() {
        let line = line.trim();
        if !line.starts_with('|') {
            continue;
        }
        let cells: Vec<&str> = line.trim_matches('|').split('|').map(str::trim).collect();
        if cells.len() < 2 {
            continue;
        }
        let (Some(file), Some(request)) = (ticked(cells[0]), ticked(cells[1])) else { continue };
        if !file.ends_with(".json") || file.contains('/') {
            continue;
        }
        let mut parts = request.split_whitespace();
        let (Some(method), Some(url)) = (parts.next(), parts.next()) else { continue };
        let method = method.to_ascii_uppercase();
        if !matches!(method.as_str(), "GET" | "POST" | "PUT" | "DELETE") {
            continue;
        }
        if known.is_some_and(|k| k.iter().any(|n| file.strip_suffix(".json") == Some(n.as_str()))) {
            continue;
        }
        let Some(path) = request_path(url) else {
            if !url.starts_with('/') && !url.starts_with("http") {
                continue;
            }
            report.skipped.push(format!("{file}: {method} {url} (placeholder or not an api path)"));
            continue;
        };
        let key = format!("{method} {path}");
        if map.contains_key(&key) {
            continue;
        }
        if !dir.join(file).is_file() {
            report.skipped.push(format!("{file}: listed in INDEX.md but missing"));
            continue;
        }
        let status = cells.get(2).and_then(|s| s.trim_matches('`').parse::<u64>().ok()).unwrap_or(200);
        map.insert(key, entry(dir, file, status, ""));
    }
    Ok(true)
}

fn ticked(cell: &str) -> Option<&str> {
    let inner = cell.strip_prefix('`')?;
    let end = inner.find('`')?;
    Some(&inner[..end])
}

/// keys use the path from the first /api segment exactly like FixtureTransport
fn request_path(url: &str) -> Option<String> {
    let path = match url.split_once("://") {
        Some((_, rest)) => &rest[rest.find('/')?..],
        None => url,
    };
    if path.contains('<') || path.contains('>') || path.contains(char::is_whitespace) {
        return None;
    }
    let route = path.split('?').next().unwrap_or("");
    let start = route
        .match_indices("/api")
        .find(|(i, _)| matches!(route.as_bytes().get(i + 4), None | Some(b'/')))
        .map(|(i, _)| i)?;
    Some(path[start..].to_string())
}

fn entry(dir: &Path, file: &str, status: u64, content_type: &str) -> Value {
    let parsed: Option<Value> = std::fs::read(dir.join(file)).ok().and_then(|b| serde_json::from_slice(&b).ok());
    if let Some(v) = parsed.as_ref().filter(|v| v.get("_binary").and_then(Value::as_bool) == Some(true)) {
        let mime = ["_listed_type", "_content_type"]
            .iter()
            .filter_map(|k| v.get(*k).and_then(Value::as_str))
            .find(|s| !s.is_empty() && *s != "application/octet-stream")
            .unwrap_or("application/octet-stream");
        let status = v.get("_status").and_then(Value::as_u64).unwrap_or(status);
        return json!({
            "status": status,
            "body": "baka-dev placeholder: the binary body of this fixture was not captured\n",
            "contentType": mime,
        });
    }
    let mut e = json!({"file": file, "status": status});
    if !content_type.is_empty() {
        e["contentType"] = json!(content_type);
    }
    e
}

fn shifted_week(dir: &Path, entry: &Value, delta: i64) -> Option<Value> {
    let mut data = fixture_json(dir, entry)?;
    for day in data.get_mut("Days")?.as_array_mut()? {
        let old = day["Date"].as_str()?;
        let date = canon::add_days(old.get(..10)?, delta)?;
        day["Date"] = json!(format!("{date}{}", &old[10..]));
    }
    Some(json!({"status": entry["status"], "body": data.to_string()}))
}

/// keys that depend on today get the nearest captured response
fn aliases(dir: &Path, map: &mut Map, today: &str, report: &mut Report) {
    if let Some(monday) = canon::monday_of(today) {
        let weeks: Vec<String> = [Some(monday.clone()), canon::add_days(&monday, 7)].into_iter().flatten().collect();
        let mut series: BTreeMap<String, Vec<(i64, String)>> = BTreeMap::new();
        for key in map.keys() {
            let Some((prefix, date)) = key.split_once("?date=") else { continue };
            if !key.starts_with("GET ") || date.contains('&') {
                continue;
            }
            if let Some(days) = day_number(date) {
                series.entry(prefix.to_string()).or_default().push((days, key.clone()));
            }
        }
        for (prefix, captured) in series {
            for week in &weeks {
                let key = format!("{prefix}?date={week}");
                if map.contains_key(&key) {
                    continue;
                }
                let Some(target) = day_number(week) else { continue };
                let Some((origin, source)) = captured.iter().min_by_key(|(d, _)| (d - target).abs()) else { continue };
                let original = &map[source];
                let entry = if prefix.starts_with("GET /api/3/timetable/actual") {
                    shifted_week(dir, original, target - origin).unwrap_or_else(|| original.clone())
                } else {
                    original.clone()
                };
                report.aliases.push(format!("{key} -> {source}"));
                map.insert(key, entry);
            }
        }
    }

    let homework = format!("GET {}", canon::homeworks(today));
    if !map.contains_key(&homework) {
        let source = map.keys().find(|k| k.starts_with(&format!("GET {}?", canon::HOMEWORKS))).cloned();
        if let Some(source) = source {
            let entry = map[&source].clone();
            report.aliases.push(format!("{homework} -> {source}"));
            map.insert(homework, entry);
        }
    }

    let concepts = format!("POST {}", canon::KOMENS_CONCEPTS);
    if let std::collections::btree_map::Entry::Vacant(slot) = map.entry(concepts) {
        report.aliases.push(format!("{} -> empty list", slot.key()));
        slot.insert(json!({"status": 200, "body": "{\"Messages\":[]}"}));
    }

    let regular = format!("GET {}", canon::regular_payments(1));
    let summary = format!("GET {}", canon::REGULAR_SUMMARY);
    if !map.contains_key(&regular) {
        if let Some(status) = map.get(&summary).and_then(|e| e.get("status")).and_then(Value::as_u64) {
            if status != 200 {
                report.aliases.push(format!("{regular} -> status {status} like the summary"));
                map.insert(regular, json!({"status": status, "body": ""}));
            }
        }
    }
}

fn day_number(date: &str) -> Option<i64> {
    let (y, m, d) = canon::parse_date(date)?;
    Some(canon::days_from_civil(y, m, d))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn paths() {
        assert_eq!(request_path("/api/3/marks").as_deref(), Some("/api/3/marks"));
        assert_eq!(request_path("https://sluzby.example/api/v1/municipality/A%20B").as_deref(), Some("/api/v1/municipality/A%20B"));
        assert_eq!(request_path("/api/3/absence/canexcuse/<studentId>"), None);
        assert_eq!(request_path("/apifoo"), None);
    }

    #[test]
    fn index_rows() {
        let dir = std::env::temp_dir().join(format!("baka-dev-index-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("user.json"), r#"{"UserType":"parents","Students":[{"Name":"Eva"}]}"#).unwrap();
        std::fs::write(dir.join("received.json"), "{\"Messages\":[]}").unwrap();
        std::fs::write(dir.join("tt.json"), r#"{"Days":[{"Date":"2026-09-22T00:00:00+02:00"}]}"#).unwrap();
        let md = "| file | request | status |\n|---|---|---|\n\
                  | `user.json` | `GET /api/3/user` | 200 |\n\
                  | `received.json` | `POST /api/3/komens/messages/received (empty body)` | 200 |\n\
                  | `tt.json` | `GET /api/3/timetable/actual?date=2026-09-21` | 200 |\n\
                  | `gone.json` | `GET /api/3/<id>` | 403 |\n";
        std::fs::write(dir.join("INDEX.md"), md).unwrap();
        let (map, report) = build(&dir, "2026-10-02", None).unwrap();
        let (file, _) = build_one(&dir, "2026-10-02", None, true).unwrap();
        let controller: Map = serde_json::from_slice(&std::fs::read(file).unwrap()).unwrap();
        let user: Value = serde_json::from_str(controller["GET /api/3/user"]["body"].as_str().unwrap()).unwrap();
        assert_eq!(user["UserType"], "controller");
        assert_eq!(user["Students"][0]["Name"], "Eva");
        assert_eq!(fixture_json(&dir, &map["GET /api/3/user"]).unwrap()["UserType"], "parents");
        std::fs::remove_dir_all(&dir).unwrap();
        assert_eq!(map["GET /api/3/user"]["file"], "user.json");
        assert_eq!(map["POST /api/3/komens/messages/received"]["file"], "received.json");
        let date = |monday: &str| {
            let body = &map[&format!("GET /api/3/timetable/actual?date={monday}")]["body"];
            serde_json::from_str::<Value>(body.as_str().unwrap()).unwrap()["Days"][0]["Date"].clone()
        };
        assert_eq!(date("2026-09-28"), "2026-09-29T00:00:00+02:00");
        assert_eq!(date("2026-10-05"), "2026-10-06T00:00:00+02:00");
        assert!(map.contains_key("POST /api/3/komens/concepts"));
        assert_eq!(report.skipped.len(), 1);
    }
}
