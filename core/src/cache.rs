use std::fs;
use std::io::{self, BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

use serde::{Deserialize, Serialize};

use crate::sha256_hex;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Entry {
    pub ts: i64,
    pub status: u16,
    pub body: String,
}

#[derive(Serialize, Deserialize)]
struct Stored {
    ts: i64,
    status: u16,
    method: String,
    path: String,
    body: String,
}

pub fn key_string(method: &str, path: &str, body: &str) -> String {
    format!("{} {}\n{}", method.to_ascii_uppercase(), path, body)
}

pub fn key(method: &str, path: &str, body: &str) -> String {
    sha256_hex(key_string(method, path, body).as_bytes())
}

pub fn file_path(data_dir: &Path, pid: &str, method: &str, path: &str, body: &str) -> PathBuf {
    data_dir.join("cache").join(pid).join(format!("{}.json", key(method, path, body)))
}

pub fn read(data_dir: &Path, pid: &str, method: &str, path: &str, body: &str) -> Option<Entry> {
    let raw = fs::read(file_path(data_dir, pid, method, path, body)).ok()?;
    let stored: Stored = serde_json::from_slice(&raw).ok()?;
    Some(Entry { ts: stored.ts, status: stored.status, body: stored.body })
}

#[allow(clippy::too_many_arguments)]
pub fn write(
    data_dir: &Path,
    pid: &str,
    method: &str,
    path: &str,
    body: &str,
    status: u16,
    text: &str,
    ts: i64,
) -> io::Result<()> {
    let stored = Stored {
        ts,
        status,
        method: method.to_ascii_uppercase(),
        path: path.to_string(),
        body: text.to_string(),
    };
    let bytes = serde_json::to_vec(&stored).map_err(io::Error::other)?;
    write_atomic(&file_path(data_dir, pid, method, path, body), &bytes)
}

pub fn remove_profile(data_dir: &Path, pid: &str) -> io::Result<()> {
    if !crate::accounts::is_profile_id(pid) {
        return Err(io::Error::new(io::ErrorKind::InvalidInput, "invalid profile id"));
    }
    for result in [
        fs::remove_dir_all(data_dir.join("cache").join(pid)),
        fs::remove_dir_all(data_dir.join("tmp").join(pid)),
        fs::remove_file(data_dir.join("sync").join(format!("{pid}.json"))),
    ] {
        if let Err(e) = result {
            if e.kind() != io::ErrorKind::NotFound {
                return Err(e);
            }
        }
    }
    Ok(())
}

const ATTACHMENT_LIMIT: u64 = 64 * 1024 * 1024;
const MAX_ATTACHMENTS: usize = 128;
const MAX_HEADER: u64 = 4096;

fn attachment_path(data_dir: &Path, pid: &str, path: &str) -> PathBuf {
    data_dir.join("cache").join(pid).join("attachments").join(sha256_hex(path.as_bytes()))
}

/// One atomic file pairs the response metadata with the original binary body.
pub(crate) fn save_attachment(data_dir: &Path, pid: &str, path: &str, name: &str, mime: &str, body: &[u8]) -> io::Result<()> {
    let target = attachment_path(data_dir, pid, path);
    let mut header = serde_json::to_vec(&(name, mime)).map_err(io::Error::other)?;
    header.push(b'\n');
    let mut total = (header.len() + body.len()) as u64;
    if total > ATTACHMENT_LIMIT || header.len() as u64 > MAX_HEADER {
        let _ = fs::remove_file(target);
        return Ok(());
    }
    let dir = target.parent().unwrap();
    fs::create_dir_all(dir)?;
    let mut entries = Vec::new();
    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        if entry.path() != target {
            let meta = entry.metadata()?;
            entries.push((meta.modified()?, meta.len(), entry.path()));
            total += meta.len();
        }
    }
    if total > ATTACHMENT_LIMIT || entries.len() >= MAX_ATTACHMENTS {
        entries.sort_unstable_by_key(|e| e.0);
        let mut count = entries.len();
        for (_, size, file) in entries {
            if total <= ATTACHMENT_LIMIT && count < MAX_ATTACHMENTS {
                break;
            }
            fs::remove_file(file)?;
            total -= size;
            count -= 1;
        }
    }
    write_parts(&target, &[&header, body])
}

pub(crate) fn attachment(data_dir: &Path, pid: &str, path: &str) -> Option<(String, String, Vec<u8>)> {
    let file = fs::File::open(attachment_path(data_dir, pid, path)).ok()?;
    let size = file.metadata().ok()?.len();
    if size > ATTACHMENT_LIMIT {
        return None;
    }
    let mut input = BufReader::new(file);
    let mut header = String::new();
    (&mut input).take(MAX_HEADER).read_line(&mut header).ok()?;
    let (name, mime) = serde_json::from_str(header.strip_suffix('\n')?).ok()?;
    let mut body = Vec::with_capacity(size as usize - header.len());
    input.read_to_end(&mut body).ok()?;
    Some((name, mime, body))
}

const VAULT_LIMIT: u64 = 128 * 1024 * 1024;
const MAX_EXCLUDED: usize = 512;

#[derive(Default, Deserialize, Serialize)]
pub(crate) struct OfflineLibrary {
    pub generation: String,
    items: Vec<OfflineFile>,
    excluded: Vec<String>,
}

#[derive(Deserialize, Serialize)]
struct OfflineFile {
    path: String,
    name: String,
    mime: String,
    size: u64,
    error: String,
    id: String,
}

type VaultResult<T> = Result<T, &'static str>;

impl OfflineFile {
    fn file(&self, dir: &Path) -> VaultResult<PathBuf> {
        if self.id.len() != 32 || !self.id.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err("read_failed");
        }
        Ok(dir.join(&self.id))
    }
}

impl OfflineLibrary {
    pub fn load(dir: &Path) -> VaultResult<Self> {
        match fs::read(dir.join("index.json")) {
            Ok(raw) => serde_json::from_slice(&raw).map_err(|_| "read_failed"),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(Self::default()),
            Err(_) => Err("read_failed"),
        }
    }

    fn commit(&self, dir: &Path) -> VaultResult<()> {
        let bytes = serde_json::to_vec(self).map_err(|_| "save_failed")?;
        write_atomic(&dir.join("index.json"), &bytes).map_err(|_| "save_failed")
    }

    fn size(&self) -> u64 {
        self.items.iter().map(|f| f.size).sum()
    }

    pub fn list(&self, dir: &Path) -> VaultResult<serde_json::Value> {
        // A crash between publishing a blob and updating the index can leave an unreferenced file.
        if dir.exists() {
            for entry in fs::read_dir(dir).map_err(|_| "read_failed")? {
                let entry = entry.map_err(|_| "read_failed")?;
                let name = entry.file_name();
                if name != "index.json" && !self.items.iter().any(|f| name == f.id.as_str()) {
                    fs::remove_file(entry.path()).map_err(|_| "save_failed")?;
                }
            }
        }
        let items: Vec<_> = self.items.iter().rev().map(|f| serde_json::json!({
            "path":f.path, "name":f.name, "size":f.size, "error":f.error
        })).collect();
        let total = self.size();
        Ok(serde_json::json!({"ok":true, "items":serde_json::Value::Array(items), "total":total, "limit":VAULT_LIMIT,
            "full":self.items.len() >= MAX_ATTACHMENTS || total >= VAULT_LIMIT,
            "paused":self.excluded.len() >= MAX_EXCLUDED}))
    }

    pub fn lookup(&self, dir: &Path, path: &str, open: bool) -> VaultResult<serde_json::Value> {
        let Some(item) = self.items.iter().find(|f| f.path == path && f.error.is_empty()) else {
            return if open { Err("read_failed") } else { Ok(serde_json::json!({"ok":true,"saved":false})) };
        };
        let file = item.file(dir)?;
        if !fs::metadata(&file).is_ok_and(|m| m.is_file() && m.len() == item.size) {
            return Err("read_failed");
        }
        if open {
            Ok(serde_json::json!({"ok":true,"file":file,"name":item.name,"mime":item.mime,"size":item.size}))
        } else {
            Ok(serde_json::json!({"ok":true,"saved":true,"size":item.size}))
        }
    }

    pub fn remove(&mut self, dir: &Path, path: &str) -> VaultResult<serde_json::Value> {
        let pos = self.items.iter().position(|f| f.path == path).ok_or("read_failed")?;
        let item = self.items.remove(pos);
        if self.excluded.len() < MAX_EXCLUDED {
            let hash = sha256_hex(path.as_bytes());
            if !self.excluded.contains(&hash) {
                self.excluded.push(hash);
            }
        }
        self.generation = crate::random_hex(16);
        self.commit(dir)?;
        if item.error.is_empty() {
            let file = item.file(dir)?;
            if file.exists() {
                fs::remove_file(file).map_err(|_| "save_failed")?;
            }
        }
        Ok(serde_json::json!({"ok":true}))
    }

    pub fn check_save(&mut self, dir: &Path, path: &str, auto: bool) -> VaultResult<Option<serde_json::Value>> {
        if let Some(item) = self.items.iter().find(|f| f.path == path) {
            if item.error.is_empty() {
                return self.lookup(dir, path, false).map(Some);
            }
            if auto {
                return Ok(Some(serde_json::json!({"ok":true,"skipped":true})));
            }
        } else if auto && (self.excluded.len() >= MAX_EXCLUDED || self.excluded.contains(&sha256_hex(path.as_bytes()))) {
            return Ok(Some(serde_json::json!({"ok":true,"skipped":true})));
        } else if self.items.len() >= MAX_ATTACHMENTS {
            return Err("vault_full");
        }
        if self.size() >= VAULT_LIMIT {
            return Err("vault_full");
        }
        if self.generation.is_empty() {
            self.generation = crate::random_hex(16);
            self.commit(dir)?;
        }
        Ok(None)
    }

    pub fn store(&mut self, dir: &Path, path: &str, name: &str, result: VaultResult<(String, String, Vec<u8>)>) -> VaultResult<serde_json::Value> {
        if let Some(saved) = self.check_save(dir, path, false)? {
            return Ok(saved);
        }
        let mut item = OfflineFile {
            path: path.into(), name: name.into(), mime: String::new(), size: 0, error: String::new(), id: String::new(),
        };
        let result = result.and_then(|(name, mime, bytes)| {
            if bytes.len() as u64 > VAULT_LIMIT - self.size() {
                return Err("vault_full");
            }
            // Never reuse a path for which an Android viewer may still hold a read grant.
            item.id = crate::random_hex(16);
            write_atomic(&item.file(dir)?, &bytes).map_err(|_| "save_failed")?;
            item.name = name;
            item.mime = if mime.len() <= 128 { mime } else { "application/octet-stream".into() };
            item.size = bytes.len() as u64;
            Ok(serde_json::json!({"ok":true,"saved":true,"size":item.size}))
        });
        if let Err(e) = &result {
            item.error = (*e).into();
        }
        self.items.retain(|f| f.path != path);
        self.items.push(item);
        if let Err(e) = self.commit(dir) {
            if result.is_ok() {
                let _ = fs::remove_file(self.items.last().unwrap().file(dir)?);
            }
            return Err(e);
        }
        result
    }
}

static TMP_COUNTER: AtomicU64 = AtomicU64::new(0);

pub fn write_atomic(path: &Path, bytes: &[u8]) -> io::Result<()> {
    write_parts(path, &[bytes])
}

fn write_parts(path: &Path, parts: &[&[u8]]) -> io::Result<()> {
    let dir = path.parent().ok_or_else(|| io::Error::other("path has no parent"))?;
    fs::create_dir_all(dir)?;
    let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("file");
    let n = TMP_COUNTER.fetch_add(1, Ordering::Relaxed);
    let tmp = dir.join(format!(".{name}.{}.{n}.tmp", std::process::id()));
    let result = (|| {
        let mut f = fs::File::create(&tmp)?;
        for part in parts {
            f.write_all(part)?;
        }
        f.sync_all()?;
        fs::rename(&tmp, path)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    result
}
