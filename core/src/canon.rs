pub const API_VERSION: &str = "/api/3";
pub const USER: &str = "/api/3/user";
pub const TIMETABLE_ACTUAL: &str = "/api/3/timetable/actual";
pub const MARKS: &str = "/api/3/marks";
pub const MEASURES: &str = "/api/3/marks/measures";
pub const KOMENS_UNREAD: &str = "/api/3/komens/messages/unread";
pub const KOMENS_RECEIVED: &str = "/api/3/komens/messages/received";
pub const KOMENS_NOTICEBOARD: &str = "/api/3/komens/messages/noticeboard";
pub const KOMENS_SENT: &str = "/api/3/komens/messages/sent";
pub const KOMENS_RATING: &str = "/api/3/komens/messages/rating";
pub const KOMENS_APOLOGY: &str = "/api/3/komens/messages/apology";
pub const KOMENS_CONCEPTS: &str = "/api/3/komens/concepts";
pub const HOMEWORKS: &str = "/api/3/homeworks";
pub const EVENTS: &str = "/api/3/events";
pub const EVENTS_MY: &str = "/api/3/events/my";
pub const REGULAR_SUMMARY: &str = "/api/3/payments/regularpayments/summary";
pub const MARKS_WHAT_IF: &str = "/api/3/marks/what-if";
pub const EMERGENCY_START: &str = "/api/3/emergency/startemergency";
pub const CENTRAL_STATUS: &str = "central:/api/v1/Emergency/Status";
pub const CENTRAL_END: &str = "central:/api/v1/Emergency/End";

/// wire module keys compared lowercased
pub const MODULE_TIMETABLE: &str = "timetable";
pub const MODULE_MARKS: &str = "marks";
pub const MODULE_KOMENS: &str = "komens";
pub const MODULE_HOMEWORKS: &str = "homeworks";
pub const MODULE_EVENTS: &str = "events";
pub const MODULE_PAYMENTS: &str = "payments";

pub const CACHED_POSTS: &[&str] =
    &[KOMENS_RECEIVED, KOMENS_SENT, KOMENS_NOTICEBOARD, KOMENS_RATING, KOMENS_APOLOGY, KOMENS_CONCEPTS];

pub fn cached_by_default(method: &str, path: &str) -> bool {
    if path.starts_with("central:") {
        return false;
    }
    let route = path.split('?').next().unwrap_or("");
    method.eq_ignore_ascii_case("GET") || (method.eq_ignore_ascii_case("POST") && CACHED_POSTS.contains(&route))
}

pub fn is_read_only_post(method: &str, route: &str) -> bool {
    method.eq_ignore_ascii_case("POST") && (CACHED_POSTS.contains(&route) || route == MARKS_WHAT_IF)
}

/// lowercased module keys of a /api/3/user body with the homework alias folded in
pub fn module_keys(user: &serde_json::Value) -> Option<std::collections::BTreeSet<String>> {
    let list = user.get("EnabledModules")?.as_array()?;
    let keys = list
        .iter()
        .filter_map(|m| m.get("Module").and_then(serde_json::Value::as_str))
        .map(|m| {
            let k = m.trim().to_ascii_lowercase();
            if k == "homework" { MODULE_HOMEWORKS.to_string() } else { k }
        })
        .collect();
    Some(keys)
}

/// SemesterId with the app key Id as fallback
pub fn actual_semester_id(user: &serde_json::Value) -> Option<String> {
    let sem = user.pointer("/SettingModules/Common/ActualSemester")?;
    ["SemesterId", "Id"].iter().find_map(|k| match sem.get(*k)? {
        serde_json::Value::String(s) if !s.trim().is_empty() => Some(s.trim().to_string()),
        serde_json::Value::Number(n) => Some(n.to_string()),
        _ => None,
    })
}

pub fn timetable_actual(monday: &str) -> String {
    format!("{TIMETABLE_ACTUAL}?date={monday}")
}

/// school year window with the year switching on 1 july
pub fn homeworks(today: &str) -> String {
    let (y, m, _) = parse_date(today).unwrap_or((2000, 9, 1));
    let start = if m >= 7 { y } else { y - 1 };
    format!("{HOMEWORKS}?from={start}-06-30&to={}-09-01", start + 1)
}

pub(crate) const PAYMENT_PAGE_SIZE: usize = 15;

pub fn regular_payments(page: u32) -> String {
    format!("/api/3/payments/regularpayments?filter=All&pageNumber={page}&pageSize={PAYMENT_PAGE_SIZE}&sort=desc")
}

pub fn encode_component(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&b) {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

pub fn parse_date(s: &str) -> Option<(i64, u32, u32)> {
    let d = s.get(..10)?;
    let b = d.as_bytes();
    if b[4] != b'-' || b[7] != b'-' {
        return None;
    }
    let y = d[..4].parse().ok()?;
    let m = d[5..7].parse().ok()?;
    let day = d[8..10].parse().ok()?;
    ((1..=12).contains(&m) && (1..=31).contains(&day)).then_some((y, m, day))
}

pub fn days_from_civil(y: i64, m: u32, d: u32) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let m = m as i64;
    let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d as i64 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}

pub fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    (y, m, d)
}

pub fn format_date(days: i64) -> String {
    let (y, m, d) = civil_from_days(days);
    format!("{y:04}-{m:02}-{d:02}")
}

/// 0 is monday
pub fn weekday(date: &str) -> Option<u32> {
    let (y, m, d) = parse_date(date)?;
    Some((days_from_civil(y, m, d) + 3).rem_euclid(7) as u32)
}

pub fn add_days(date: &str, n: i64) -> Option<String> {
    let (y, m, d) = parse_date(date)?;
    Some(format_date(days_from_civil(y, m, d) + n))
}

pub fn monday_of(date: &str) -> Option<String> {
    let wd = weekday(date)?;
    add_days(date, -(wd as i64))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dates() {
        assert_eq!(weekday("2026-10-05"), Some(0));
        assert_eq!(monday_of("2026-10-02").as_deref(), Some("2026-09-28"));
        assert_eq!(monday_of("2026-10-04T10:00:00").as_deref(), Some("2026-09-28"));
        assert_eq!(add_days("2026-12-31", 1).as_deref(), Some("2027-01-01"));
        assert_eq!(add_days("2028-02-28", 1).as_deref(), Some("2028-02-29"));
        assert_eq!(parse_date("2026-13-01"), None);
    }

    #[test]
    fn homework_window() {
        assert_eq!(homeworks("2026-10-02"), "/api/3/homeworks?from=2026-06-30&to=2027-09-01");
        assert_eq!(homeworks("2027-03-01"), "/api/3/homeworks?from=2026-06-30&to=2027-09-01");
        assert_eq!(homeworks("2027-07-01"), "/api/3/homeworks?from=2027-06-30&to=2028-09-01");
    }

    #[test]
    fn encoding() {
        assert_eq!(encode_component("056Y|BP[U2"), "056Y%7CBP%5BU2");
        assert!(cached_by_default("POST", KOMENS_RECEIVED));
        assert!(!cached_by_default("POST", "/api/3/komens/message"));
        assert!(!cached_by_default("PUT", MARKS));
        assert!(!cached_by_default("GET", CENTRAL_STATUS));
    }

    #[test]
    fn modules_and_semester() {
        let user = serde_json::json!({
            "EnabledModules": [{"Module": "ClassBook"}, {"Module": "Homeworks"}, {"Module": "MARKS"}, {"Module": "homework"}],
            "SettingModules": {"Common": {"ActualSemester": {"SemesterId": "2", "From": "x"}}}
        });
        let keys = module_keys(&user).unwrap();
        assert!(keys.contains("classbook") && keys.contains(MODULE_HOMEWORKS) && keys.contains(MODULE_MARKS));
        assert!(!keys.contains("homework"));
        assert_eq!(actual_semester_id(&user).as_deref(), Some("2"));
        let app_key = serde_json::json!({"SettingModules": {"Common": {"ActualSemester": {"Id": 1}}}});
        assert_eq!(actual_semester_id(&app_key).as_deref(), Some("1"));
        assert_eq!(module_keys(&serde_json::json!({})), None);
    }
}
