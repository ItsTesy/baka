use serde_json::{Value, json};

use crate::http::{self, Request};
use crate::{Core, cache, now_ms};

pub const DIRECTORY_BASE: &str = "https://sluzby.bakalari.cz/";
pub const CAMPAIGN_BASE: &str = "https://campaign.bakalari.cz/bannerinfo/MobileApp/";
const PUBLIC_CACHE: &str = "_public";

pub fn normalize_school_url(input: &str) -> Option<String> {
    let s = input.trim();
    if s.is_empty() || s.chars().any(|c| c.is_whitespace() || c.is_control() || c == '\\') {
        return None;
    }
    let lower = s.to_ascii_lowercase();
    let rest = if lower.starts_with("https://") {
        &s[8..]
    } else if lower.starts_with("http://") {
        &s[7..]
    } else if s.contains("://") {
        return None;
    } else {
        s
    };
    let rest = rest.split(['?', '#']).next().unwrap_or("");
    let (host, path) = match rest.find('/') {
        Some(i) => (&rest[..i], &rest[i..]),
        None => (rest, ""),
    };
    let host = host.to_ascii_lowercase();
    let host_ok = !host.is_empty()
        && !host.starts_with('.')
        && !host.starts_with('-')
        && host.bytes().all(|b| b.is_ascii_alphanumeric() || b"-.:[]".contains(&b));
    if !host_ok {
        return None;
    }
    let mut kept: Vec<&str> = Vec::new();
    for seg in path.split('/').filter(|p| !p.is_empty()) {
        let l = seg.to_ascii_lowercase();
        if l == "login" || l.starts_with("login.aspx") || l == "next" || l.starts_with("next.") {
            break;
        }
        if seg == "." || seg == ".." || !seg.bytes().all(|b| b.is_ascii_graphic()) {
            return None;
        }
        kept.push(seg);
    }
    if kept.last().is_some_and(|s| s.eq_ignore_ascii_case("3"))
        && kept.len() >= 2
        && kept[kept.len() - 2].eq_ignore_ascii_case("api")
    {
        kept.truncate(kept.len() - 2);
    } else if kept.last().is_some_and(|s| s.eq_ignore_ascii_case("api")) {
        kept.pop();
    }
    let mut url = format!("https://{host}");
    for seg in kept {
        url.push('/');
        url.push_str(seg);
    }
    Some(url)
}

pub fn is_directory_url(url: &str) -> bool {
    (url.starts_with(DIRECTORY_BASE) || url.starts_with(CAMPAIGN_BASE))
        && !url.chars().any(|c| c.is_whitespace() || c.is_control() || c == '\\' || c == '#')
}

pub fn public_get(core: &Core, url: &str) -> Value {
    if !is_directory_url(url) {
        return json!({"ok": false, "status": 0, "body": "", "error": "only https://sluzby.bakalari.cz/ and campaign banner urls are allowed"});
    }
    let req = Request::new("GET", url).header("Accept", "application/json");
    let cached = || cache::read(core.data_dir(), PUBLIC_CACHE, "GET", url, "");
    let offline = |status: u16, body: String, error: String| match cached() {
        Some(hit) => json!({"ok": true, "status": hit.status, "body": hit.body, "ts": hit.ts, "fromCache": true, "offline": true, "error": ""}),
        None => json!({"ok": false, "status": status, "body": body, "offline": true, "error": error}),
    };
    match http::send(core.transport(), &req) {
        Ok(resp) if (200..300).contains(&resp.status) => {
            let text = resp.text();
            let ts = now_ms();
            let _ = cache::write(core.data_dir(), PUBLIC_CACHE, "GET", url, "", resp.status, &text, ts);
            json!({"ok": true, "status": resp.status, "body": text, "ts": ts, "error": ""})
        }
        Ok(resp) if resp.status >= 500 => offline(resp.status, resp.text(), format!("server error {}", resp.status)),
        Ok(resp) => json!({"ok": false, "status": resp.status, "body": resp.text(), "error": format!("http {}", resp.status)}),
        Err(e) => offline(0, String::new(), e.to_string()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes() {
        let n = |s| normalize_school_url(s);
        assert_eq!(n("bakalari.example.cz").as_deref(), Some("https://bakalari.example.cz"));
        assert_eq!(n(" https://Bakalari.Example.cz/ ").as_deref(), Some("https://bakalari.example.cz"));
        assert_eq!(n("http://example.cz/bakaweb/login").as_deref(), Some("https://example.cz/bakaweb"));
        assert_eq!(n("https://example.cz/login.aspx?ReturnUrl=x").as_deref(), Some("https://example.cz"));
        assert_eq!(n("https://example.cz/next/prehled.aspx").as_deref(), Some("https://example.cz"));
        assert_eq!(n("https://example.cz/bakalari/api/3").as_deref(), Some("https://example.cz/bakalari"));
        assert_eq!(n("https://example.cz:8443/").as_deref(), Some("https://example.cz:8443"));
        assert_eq!(n("ftp://example.cz"), None);
        assert_eq!(n("https://user@example.cz"), None);
        assert_eq!(n("exa mple.cz"), None);
        assert_eq!(n(""), None);
    }

    #[test]
    fn directory_allowlist() {
        assert!(is_directory_url("https://sluzby.bakalari.cz/api/v1/municipality"));
        assert!(!is_directory_url("https://sluzby.bakalari.cz.evil.example/api"));
        assert!(!is_directory_url("http://sluzby.bakalari.cz/api/v1/municipality"));
        assert!(!is_directory_url("https://evil.example/https://sluzby.bakalari.cz/"));
        assert!(is_directory_url("https://campaign.bakalari.cz/bannerinfo/MobileApp/eyJzaWQiOjF9"));
        assert!(!is_directory_url("https://campaign.bakalari.cz/log/show/1049"));
        assert!(!is_directory_url("https://campaign.bakalari.cz/log/click/1049"));
    }
}
