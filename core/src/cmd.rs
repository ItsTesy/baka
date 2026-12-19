use std::path::{Path, PathBuf};

use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use serde::Deserialize;
use serde_json::{Value, json};

use crate::accounts::Profile;
use crate::http::{self, Request, Response};
use crate::{CallOpts, CallResult, Core, Sent, auth, cache, directory, now_ms, random_hex};

const MAX_UPLOAD: u64 = 64 * 1024 * 1024;

#[derive(Debug, Deserialize)]
#[serde(tag = "cmd", rename_all = "camelCase")]
pub enum Cmd {
    Call {
        method: String,
        path: String,
        #[serde(default)]
        body: Value,
        #[serde(default)]
        opts: Value,
    },
    Peek {
        method: String,
        path: String,
        #[serde(default)]
        body: Value,
        #[serde(default)]
        pid: Option<String>,
    },
    PublicGet {
        url: String,
    },
    Login {
        url: String,
        username: String,
        password: String,
        #[serde(default, rename = "schoolName")]
        school_name: Option<String>,
        #[serde(default, rename = "oneTime")]
        one_time: bool,
    },
    EndOneTime,
    Profiles,
    ActiveProfile,
    SwitchProfile {
        pid: String,
    },
    RemoveProfile {
        pid: String,
    },
    Settings,
    SetSetting {
        key: String,
        #[serde(default)]
        value: Value,
        #[serde(default, rename = "valueJson")]
        value_json: Option<String>,
    },
    SetThemeColors {
        colors: Value,
    },
    Download {
        path: String,
        #[serde(default)]
        filename: String,
        #[serde(default)]
        pid: Option<String>,
    },
    ExcuseWriter {
        action: String,
        pid: String,
        data: Value,
    },
    Vault {
        action: String,
        pid: String,
        #[serde(default)]
        path: String,
        #[serde(default)]
        name: String,
    },
    Upload {
        path: String,
        file: String,
        #[serde(default)]
        name: String,
        #[serde(default)]
        mime: String,
        #[serde(default)]
        pid: Option<String>,
    },
    Sync {
        #[serde(default)]
        now: Option<String>,
        #[serde(default)]
        manual: bool,
        #[serde(default, rename = "briefingAllowed")]
        briefing_allowed: Option<bool>,
    },
    Widget {
        #[serde(default)]
        now: Option<String>,
        #[serde(default)]
        pid: Option<String>,
    },
    Lessons {
        #[serde(default)]
        now: Option<String>,
    },
}

fn error(msg: impl Into<String>) -> String {
    json!({"ok": false, "error": msg.into()}).to_string()
}

fn body_text(v: &Value) -> String {
    match v {
        Value::Null => String::new(),
        Value::String(s) => s.clone(),
        other => other.to_string(),
    }
}

fn parse_opts(v: Value) -> Result<(CallOpts, Option<String>), String> {
    let mut obj = match v {
        Value::String(s) if !s.trim().is_empty() => serde_json::from_str::<Value>(&s).map_err(|e| format!("bad opts: {e}"))?,
        other => other,
    };
    let pid = match obj.get_mut("pid").map(Value::take) {
        Some(Value::String(pid)) => Some(pid),
        Some(_) => return Err("invalid pid".into()),
        None => None,
    };
    let opts = CallOpts {
        cache: obj.get("cache").and_then(Value::as_bool),
        form: obj.get("form").and_then(Value::as_bool).unwrap_or(false),
    };
    Ok((opts, pid))
}

fn active(core: &Core, pid: Option<&str>) -> Result<Profile, CallResult> {
    let acc = core.accounts();
    let Some(profile) = acc.active_profile() else {
        return Err(CallResult { auth_required: true, error: "no active profile".into(), ..Default::default() });
    };
    if pid.is_some_and(|id| id != profile.id) {
        return Err(CallResult::failed("profile_changed"));
    }
    Ok(profile.clone())
}

fn profiles(core: &Core) -> Value {
    let mut list = core.accounts().profiles_json();
    if let Some(items) = list.as_array_mut() {
        for p in items {
            if p["oneTime"] == true {
                continue;
            }
            let Some(pid) = p["id"].as_str() else { continue };
            let Some(entry) = core.cache_read(pid, "GET", crate::canon::KOMENS_UNREAD, "") else { continue };
            let Ok(counts) = serde_json::from_str::<Value>(&entry.body) else { continue };
            let received = counts["ReceivedCount"].as_u64();
            let board = counts["NoticeboardCount"].as_u64();
            if received.is_some() || board.is_some() {
                p["unread"] = json!(received.unwrap_or(0).saturating_add(board.unwrap_or(0)));
            }
        }
    }
    list
}

pub fn dispatch(core: &Core, cmd_json: &str) -> String {
    let cmd: Cmd = match serde_json::from_str(cmd_json) {
        Ok(c) => c,
        Err(e) => return error(format!("bad command: {e}")),
    };
    match cmd {
        Cmd::Call { method, path, body, opts } => {
            let (opts, pid) = match parse_opts(opts) {
                Ok(o) => o,
                Err(e) => return CallResult::failed(e).to_json().to_string(),
            };
            let profile = match active(core, pid.as_deref()) {
                Ok(p) => p,
                Err(e) => return e.to_json().to_string(),
            };
            core.request_for(&profile, &method, &path, &body_text(&body), &opts).to_json().to_string()
        }
        Cmd::Peek { method, path, body, pid } => {
            let acc = core.accounts();
            let hit = acc.active_profile()
                .filter(|p| !p.one_time && pid.as_ref().is_none_or(|id| id == &p.id))
                .and_then(|p| cache::read(core.data_dir(), &p.id, &method, &path, &body_text(&body)));
            match hit {
                Some(e) => json!({"ts": e.ts, "body": e.body}).to_string(),
                None => String::new(),
            }
        }
        Cmd::PublicGet { url } => directory::public_get(core, &url).to_string(),
        Cmd::Login { url, username, password, school_name, one_time } => {
            auth::login(core, &url, &username, &password, school_name.as_deref(), one_time).to_string()
        }
        Cmd::EndOneTime => {
            let mut acc = core.accounts();
            core.clear_guest(&mut acc);
            acc.revision += 1;
            "true".into()
        }
        Cmd::Profiles => profiles(core).to_string(),
        Cmd::ActiveProfile => {
            let acc = core.accounts();
            acc.active_profile().map(|p| p.to_json(true).to_string()).unwrap_or_default()
        }
        Cmd::SwitchProfile { pid } => {
            let mut acc = core.accounts();
            if acc.get(&pid).is_none() {
                return "false".into();
            }
            if acc.active_profile().is_some_and(|p| p.id == pid) {
                return "true".into();
            }
            let previous = acc.active.replace(pid);
            if core.save_accounts(&acc).is_err() {
                acc.active = previous;
                return "false".into();
            }
            core.clear_guest(&mut acc);
            acc.revision += 1;
            "true".into()
        }
        Cmd::RemoveProfile { pid } => core.remove_profile(&pid).is_ok().to_string(),
        Cmd::Settings => core.client_settings().to_string(),
        Cmd::SetSetting { key, value, value_json } => {
            let value = match value_json {
                Some(raw) => match serde_json::from_str(&raw) {
                    Ok(v) => v,
                    Err(e) => return error(format!("bad valueJson: {e}")),
                },
                None => value,
            };
            match core.set_setting(&key, value) {
                Ok(()) => json!({"ok": true}).to_string(),
                Err(e) => error(e),
            }
        }
        Cmd::SetThemeColors { colors } => {
            let colors = match colors {
                Value::String(s) => match serde_json::from_str(&s) {
                    Ok(v) => v,
                    Err(e) => return error(format!("bad colors: {e}")),
                },
                other => other,
            };
            match core.set_theme_colors(&colors) {
                Ok(()) => json!({"ok": true}).to_string(),
                Err(e) => error(e),
            }
        }
        Cmd::Download { path, filename, pid } => download(core, &path, &filename, pid.as_deref()).to_string(),
        Cmd::ExcuseWriter { action, pid, data } => match crate::excuse_writer::run(core, &action, &pid, &data) {
            Ok(v) => v.to_string(),
            Err(e) => error(e),
        },
        Cmd::Vault { action, pid, path, name } => match offline_vault(core, &action, &pid, &path, &name) {
            Ok(v) => v.to_string(),
            Err(e) => error(e),
        },
        Cmd::Upload { path, file, name, mime, pid } => upload(core, &path, &file, &name, &mime, pid.as_deref()).to_string(),
        Cmd::Sync { now, manual, briefing_allowed } => match briefing_allowed {
            Some(allowed) => crate::sync::run_with_permission(core, now.as_deref(), manual, allowed),
            None => crate::sync::run(core, now.as_deref(), manual),
        }.to_string(),
        Cmd::Widget { now, pid } => {
            #[cfg(feature = "emu")]
            if let Some(json) = emu_widget(core) {
                return json;
            }
            crate::widget::build_for(core, now.as_deref(), pid.as_deref()).to_string()
        }
        Cmd::Lessons { now } => crate::widget::lessons(core, now.as_deref()).to_string(),
    }
}

/// emulator only override read from widget-override.json in the data dir
#[cfg(feature = "emu")]
fn emu_widget(core: &Core) -> Option<String> {
    let raw = std::fs::read_to_string(core.data_dir().join("widget-override.json")).ok()?;
    serde_json::from_str::<Value>(&raw).ok().map(|v| v.to_string())
}

fn download(core: &Core, path: &str, filename: &str, pid: Option<&str>) -> Value {
    let fail = |e: String, auth_required: bool, offline: bool| {
        json!({"ok": false, "file": "", "name": "", "mime": "", "size": 0, "error": e, "authRequired": auth_required, "offline": offline})
    };
    let profile = match active(core, pid) {
        Ok(p) => p,
        Err(e) => return fail(e.error, e.auth_required, false),
    };
    let url = match http::api_url(&profile.url, path) {
        Ok(u) => u,
        Err(e) => return fail(e, false, false),
    };
    let req = Request::new("GET", &url).header("Accept", "*/*");
    let result = core.authed_send(&profile, req, path);
    let acc = core.accounts();
    if !acc.active_profile().is_some_and(|p| p.session == profile.session) {
        return fail("profile_changed".into(), false, false);
    }
    let pid = &profile.id;
    let (name, mime, bytes) = match result {
        Sent::Response(r) if (200..300).contains(&r.status) => downloaded(path, filename, r),
        Sent::AuthRequired(_) => return fail("authRequired".into(), true, false),
        Sent::ProfileChanged => return fail("profile_changed".into(), false, false),
        Sent::Response(r) if r.status < 500 => return fail(format!("http {}", r.status), false, false),
        Sent::Unavailable(e) => return reopen(core, &profile, path, e),
        Sent::Response(r) => return reopen(core, &profile, path, format!("http {}", r.status)),
    };
    let result = write_download(core, pid, &name, &mime, &bytes, false);
    if !profile.one_time && result["ok"] == true {
        let _ = cache::save_attachment(core.data_dir(), pid, path, &name, &mime, &bytes);
    }
    result
}

fn downloaded(path: &str, filename: &str, r: Response) -> (String, String, Vec<u8>) {
    let raw_name = r.header("Content-Disposition")
        .and_then(content_disposition_filename)
        .or_else(|| (!filename.trim().is_empty()).then(|| filename.to_string()))
        .unwrap_or_else(|| {
            let last = path.split('?').next().unwrap_or("").rsplit('/').next().unwrap_or("");
            String::from_utf8_lossy(&http::percent_decode(last)).into_owned()
        });
    let name = sanitize_filename(&raw_name);
    let mime = response_mime(&r, &name);
    (name, mime, r.body)
}

fn offline_vault(core: &Core, action: &str, pid: &str, path: &str, name: &str) -> Result<Value, &'static str> {
    if !crate::accounts::is_profile_id(pid) {
        return Err("profile_changed");
    }
    let auto = matches!(action, "received" | "sent" | "noticeboard" | "apology" | "rating" | "homework");
    let enabled = || {
        let settings = crate::lock(&core.settings);
        settings.get("mod.offlineVault") == Some(&Value::Bool(true))
            && settings.get("mod.safeMode") != Some(&Value::Bool(true))
            && settings.get("mod.privacy") != Some(&Value::Bool(true))
            && (!auto || settings.get(&format!("pluginData.offlineVault.{pid}")).is_some_and(|s| s[action] == true))
    };
    let acc = core.accounts();
    let profile = acc.active_profile().filter(|p| !p.one_time && p.id == pid).ok_or("profile_changed")?;
    if !enabled() {
        return Err("disabled");
    }
    let dir = core.data_dir().join("cache").join(pid).join("vault");
    if action == "clear" {
        if dir.exists() {
            std::fs::remove_dir_all(dir).map_err(|_| "save_failed")?;
        }
        return Ok(json!({"ok":true}));
    }
    let mut library = cache::OfflineLibrary::load(&dir)?;
    if action == "list" {
        return library.list(&dir);
    }
    let id = path.strip_prefix("/api/3/komens/attachment/").ok_or("invalid_attachment")?;
    if id.is_empty() || id.len() > 512 || !id.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.!~*'()%".contains(&b)) {
        return Err("invalid_attachment");
    }
    let url = http::api_url(&profile.url, path).map_err(|_| "invalid_attachment")?;
    let decoded = String::from_utf8(http::percent_decode(id)).map_err(|_| "invalid_attachment")?;
    if decoded.trim().is_empty() || decoded.contains(['%', '?', '#']) || decoded.chars().any(char::is_control) {
        return Err("invalid_attachment");
    }
    match action {
        "open" | "status" => return library.lookup(&dir, path, action == "open"),
        "remove" => return library.remove(&dir, path),
        "save" => (),
        _ if auto => (),
        _ => return Err("invalid_action"),
    }
    if let Some(result) = library.check_save(&dir, path, auto)? {
        return Ok(result);
    }
    let generation = library.generation;
    let profile = profile.clone();
    let revision = acc.revision;
    drop(acc);

    let req = Request::new("GET", &url).header("Accept", "*/*");
    let response = core.authed_send(&profile, req, path);
    let acc = core.accounts();
    if acc.revision != revision || !acc.active_profile().is_some_and(|p| p.session == profile.session) {
        return Err("profile_changed");
    }
    if !enabled() {
        return Err("disabled");
    }
    // Removal and commit share the account lock. A clear or removal during the GET invalidates the old generation.
    let mut current = cache::OfflineLibrary::load(&dir)?;
    if current.generation != generation {
        return Err("cancelled");
    }
    let result = match response {
        Sent::Response(r) if r.status == 200 && !r.body.is_empty() => Ok(downloaded(path, name, r)),
        Sent::ProfileChanged => return Err("profile_changed"),
        Sent::AuthRequired(_) => Err("authRequired"),
        Sent::Unavailable(_) => Err("offline"),
        Sent::Response(_) => Err("download_failed"),
    };
    current.store(&dir, path, &sanitize_filename(name), result)
}

fn reopen(core: &Core, profile: &Profile, path: &str, error: String) -> Value {
    if !profile.one_time {
        if let Some((name, mime, bytes)) = cache::attachment(core.data_dir(), &profile.id, path) {
            return write_download(core, &profile.id, &sanitize_filename(&name), &mime, &bytes, true);
        }
    }
    json!({"ok":false,"file":"","name":"","mime":"","size":0,"error":error,"authRequired":false,"offline":true})
}

fn write_download(core: &Core, pid: &str, name: &str, mime: &str, bytes: &[u8], offline: bool) -> Value {
    let target = unique_path(&core.data_dir().join("tmp").join(pid), name);
    if let Err(e) = cache::write_atomic(&target, bytes) {
        return json!({"ok": false, "file": "", "name": "", "mime": "", "size": 0, "error": format!("cannot write file: {e}")});
    }
    json!({
        "ok": true,
        "file": target.to_string_lossy(),
        "name": target.file_name().and_then(|n| n.to_str()).unwrap_or(name),
        "mime": mime,
        "size": bytes.len(),
        "offline": offline,
        "error": "",
    })
}

fn upload(core: &Core, path: &str, file: &str, name: &str, mime: &str, pid: Option<&str>) -> Value {
    let file_path = Path::new(file);
    let name = if name.trim().is_empty() {
        file_path.file_name().and_then(|n| n.to_str()).unwrap_or("soubor").to_string()
    } else {
        name.to_string()
    };
    let mime = if mime.trim().is_empty() { guess_mime(&name).to_string() } else { mime.to_string() };
    let with_meta = |mut v: Value, size: usize| {
        v["name"] = json!(name);
        v["mime"] = json!(mime);
        v["size"] = json!(size);
        v
    };
    let profile = match active(core, pid) {
        Ok(p) => p,
        Err(e) => return with_meta(e.to_json(), 0),
    };
    let url = match http::api_url(&profile.url, path) {
        Ok(u) => u,
        Err(e) => return with_meta(CallResult::failed(e).to_json(), 0),
    };
    let meta = match std::fs::metadata(file_path) {
        Ok(m) => m,
        Err(e) => return with_meta(CallResult::failed(format!("cannot read file: {e}")).to_json(), 0),
    };
    if meta.len() > MAX_UPLOAD {
        return with_meta(CallResult::failed("file is too large").to_json(), meta.len() as usize);
    }
    let bytes = match std::fs::read(file_path) {
        Ok(b) => b,
        Err(e) => return with_meta(CallResult::failed(format!("cannot read file: {e}")).to_json(), 0),
    };
    let size = bytes.len();
    let boundary = format!("----baka{}", random_hex(12));
    let body = multipart_body(&boundary, "file", &name, &mime, &bytes);
    drop(bytes);
    let req = Request::new("POST", &url)
        .header("Accept", "application/json")
        .header("Content-Type", &format!("multipart/form-data; boundary={boundary}"))
        .body(body);
    let result = match core.authed_send(&profile, req, path) {
        Sent::Response(r) => {
            let ok = (200..300).contains(&r.status);
            CallResult {
                ok,
                status: r.status,
                body: r.text(),
                ts: now_ms(),
                error: if ok { String::new() } else { format!("http {}", r.status) },
                ..Default::default()
            }
        }
        Sent::Unavailable(e) => CallResult { offline: true, error: e, ..Default::default() },
        Sent::AuthRequired(status) => crate::auth_required_result(status),
        Sent::ProfileChanged => CallResult::failed("profile_changed"),
    };
    with_meta(result.to_json(), size)
}

pub fn multipart_body(boundary: &str, field: &str, filename: &str, mime: &str, data: &[u8]) -> Vec<u8> {
    let filename: String = filename
        .chars()
        .filter(|c| !c.is_control())
        .map(|c| if c == '"' { '\'' } else { c })
        .collect();
    let mut out = Vec::with_capacity(data.len() + 256);
    out.extend_from_slice(
        format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"{field}\"; filename=\"{filename}\"\r\nContent-Type: {mime}\r\n\r\n"
        )
        .as_bytes(),
    );
    out.extend_from_slice(data);
    out.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());
    out
}

pub fn content_disposition_filename(header: &str) -> Option<String> {
    let params = split_params(header);
    let get = |key: &str| params.iter().find(|(k, _)| k.eq_ignore_ascii_case(key)).map(|(_, v)| v.as_str());
    if let Some(ext) = get("filename*") {
        if let Some(name) = decode_ext_value(ext).filter(|n| !n.trim().is_empty()) {
            return Some(name);
        }
    }
    for key in ["filename", "name"] {
        if let Some(v) = get(key).filter(|v| !v.trim().is_empty()) {
            return Some(decode_encoded_word(v));
        }
    }
    None
}

fn split_params(header: &str) -> Vec<(String, String)> {
    let mut parts = Vec::new();
    let mut cur = String::new();
    let mut quoted = false;
    let mut escaped = false;
    for c in header.chars() {
        if escaped {
            cur.push(c);
            escaped = false;
            continue;
        }
        match c {
            '\\' if quoted => escaped = true,
            '"' => quoted = !quoted,
            ';' if !quoted => parts.push(std::mem::take(&mut cur)),
            _ => cur.push(c),
        }
    }
    parts.push(cur);
    parts
        .into_iter()
        .filter_map(|p| {
            let (k, v) = p.split_once('=')?;
            Some((k.trim().to_string(), v.trim().to_string()))
        })
        .collect()
}

fn decode_ext_value(v: &str) -> Option<String> {
    let mut it = v.splitn(3, '\'');
    let charset = it.next()?.to_ascii_lowercase();
    let _lang = it.next()?;
    let bytes = http::percent_decode(it.next()?);
    if charset == "utf-8" || charset.is_empty() {
        String::from_utf8(bytes).ok()
    } else {
        Some(bytes.iter().map(|&b| b as char).collect())
    }
}

fn decode_encoded_word(v: &str) -> String {
    let lower = v.to_ascii_lowercase();
    if lower.starts_with("=?utf-8?b?") && v.ends_with("?=") && v.len() > 12 {
        if let Some(name) = STANDARD.decode(&v[10..v.len() - 2]).ok().and_then(|b| String::from_utf8(b).ok()) {
            return name;
        }
    }
    v.to_string()
}

pub fn sanitize_filename(raw: &str) -> String {
    let base = raw.rsplit(['/', '\\']).next().unwrap_or("");
    let cleaned: String = base
        .chars()
        .map(|c| if c.is_control() || "<>:\"|?*".contains(c) { '_' } else { c })
        .collect();
    let cleaned = cleaned.trim().trim_matches('.').trim().to_string();
    if cleaned.is_empty() {
        return "soubor".into();
    }
    if cleaned.len() <= 120 {
        return cleaned;
    }
    let (stem, ext) = match cleaned.rfind('.') {
        Some(i) if cleaned.len() - i <= 10 => (&cleaned[..i], &cleaned[i..]),
        _ => (cleaned.as_str(), ""),
    };
    let mut cut = 120 - ext.len();
    while !stem.is_char_boundary(cut.min(stem.len())) {
        cut -= 1;
    }
    format!("{}{ext}", &stem[..cut.min(stem.len())])
}

fn unique_path(dir: &Path, name: &str) -> PathBuf {
    let first = dir.join(name);
    if !first.exists() {
        return first;
    }
    let (stem, ext) = match name.rfind('.') {
        Some(i) if i > 0 => (&name[..i], &name[i..]),
        _ => (name, ""),
    };
    for n in 1..1000 {
        let p = dir.join(format!("{stem} ({n}){ext}"));
        if !p.exists() {
            return p;
        }
    }
    dir.join(format!("{stem} {}{ext}", random_hex(4)))
}

fn response_mime(resp: &Response, name: &str) -> String {
    let declared = resp
        .header("Content-Type")
        .and_then(|ct| ct.split(';').next())
        .map(|ct| ct.trim().to_ascii_lowercase())
        .filter(|ct| !ct.is_empty() && ct != "application/octet-stream");
    declared.unwrap_or_else(|| guess_mime(name).to_string())
}

pub fn guess_mime(name: &str) -> &'static str {
    let ext = name.rsplit_once('.').map(|(_, e)| e.to_ascii_lowercase()).unwrap_or_default();
    match ext.as_str() {
        "pdf" => "application/pdf",
        "doc" => "application/msword",
        "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xls" => "application/vnd.ms-excel",
        "xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "ppt" => "application/vnd.ms-powerpoint",
        "pptx" => "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "odt" => "application/vnd.oasis.opendocument.text",
        "ods" => "application/vnd.oasis.opendocument.spreadsheet",
        "odp" => "application/vnd.oasis.opendocument.presentation",
        "rtf" => "application/rtf",
        "txt" => "text/plain",
        "csv" => "text/csv",
        "html" | "htm" => "text/html",
        "xml" => "application/xml",
        "json" => "application/json",
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "heic" => "image/heic",
        "svg" => "image/svg+xml",
        "zip" => "application/zip",
        "rar" => "application/vnd.rar",
        "7z" => "application/x-7z-compressed",
        "mp3" => "audio/mpeg",
        "mp4" => "video/mp4",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn disposition() {
        let h = "attachment; name=\"=?utf-8?B?w7prb2wuZG9jeA==?=\"; filename*=utf-8''%C3%BAkol%201.docx";
        assert_eq!(content_disposition_filename(h).as_deref(), Some("úkol 1.docx"));
        let h = "attachment; name=\"=?utf-8?B?w7prb2wuZG9jeA==?=\"";
        assert_eq!(content_disposition_filename(h).as_deref(), Some("úkol.docx"));
        let h = "attachment; filename=\"a;b.pdf\"";
        assert_eq!(content_disposition_filename(h).as_deref(), Some("a;b.pdf"));
        assert_eq!(content_disposition_filename("inline"), None);
    }

    #[test]
    fn filenames() {
        assert_eq!(sanitize_filename("../../etc/passwd"), "passwd");
        assert_eq!(sanitize_filename("a:b?.txt"), "a_b_.txt");
        assert_eq!(sanitize_filename(".."), "soubor");
        assert_eq!(sanitize_filename(""), "soubor");
        let long = format!("{}.pdf", "č".repeat(100));
        let s = sanitize_filename(&long);
        assert!(s.len() <= 120 && s.ends_with(".pdf"));
    }
}
