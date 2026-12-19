use std::collections::BTreeMap;
use std::path::Path;

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::cache::write_atomic;
use crate::{random_bytes, sha256_hex};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub url: String,
    pub username: String,
    pub name: String,
    #[serde(default)]
    pub class_name: Option<String>,
    pub user_type: String,
    #[serde(default)]
    pub school_name: Option<String>,
    #[serde(default)]
    pub student_id: Option<String>,
    #[serde(default)]
    pub user_uid: String,
    #[serde(default)]
    pub api_version: Option<String>,
    #[serde(default)]
    pub auth_required: bool,
    #[serde(default)]
    pub students: Vec<String>,
    #[serde(default)]
    pub semester_id: Option<String>,
    #[serde(skip)]
    pub one_time: bool,
    #[serde(skip)]
    pub(crate) session: crate::auth::Session,
}

impl Profile {
    pub fn to_json(&self, active: bool) -> Value {
        json!({
            "id": self.id,
            "url": self.url,
            "username": self.username,
            "name": self.name,
            "className": self.class_name,
            "userType": self.user_type,
            "schoolName": self.school_name,
            "studentId": self.student_id,
            "active": active,
            "oneTime": self.one_time,
            "apiVersion": self.api_version,
            "authRequired": self.auth_required,
            "students": self.students,
            "semesterId": self.semester_id,
        })
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Secrets {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub password: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub refresh_token: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub excuse_writer: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Accounts {
    #[serde(default)]
    pub active: Option<String>,
    #[serde(default)]
    pub profiles: Vec<Profile>,
    #[serde(default)]
    pub secrets: BTreeMap<String, Secrets>,
    // A guest overlays the saved selection without ever changing it on disk.
    #[serde(skip)]
    pub(crate) temporary: Option<Profile>,
    #[serde(skip)]
    pub(crate) revision: u64,
}

impl Accounts {
    pub fn load(path: &Path) -> Accounts {
        let raw = match std::fs::read(path) {
            Ok(r) => r,
            Err(_) => return Accounts::default(),
        };
        match serde_json::from_slice(&raw) {
            Ok(a) => a,
            Err(_) => {
                let _ = std::fs::rename(path, path.with_extension("json.corrupt"));
                Accounts::default()
            }
        }
    }

    pub fn save(&self, path: &Path) -> Result<(), String> {
        let bytes = serde_json::to_vec_pretty(self).map_err(|e| e.to_string())?;
        write_atomic(path, &bytes).map_err(|e| format!("cannot save accounts: {e}"))
    }

    pub fn get(&self, pid: &str) -> Option<&Profile> {
        self.temporary.iter().chain(&self.profiles).find(|p| p.id == pid)
    }

    pub fn get_mut(&mut self, pid: &str) -> Option<&mut Profile> {
        self.temporary.iter_mut().chain(&mut self.profiles).find(|p| p.id == pid)
    }

    pub(crate) fn current(&self, profile: &Profile) -> bool {
        self.get(&profile.id).is_some_and(|p| p.session == profile.session)
    }

    pub fn upsert(&mut self, profile: Profile) {
        match self.get_mut(&profile.id) {
            Some(existing) => *existing = profile,
            None => self.profiles.push(profile),
        }
    }

    pub fn remove(&mut self, pid: &str) -> bool {
        let before = self.profiles.len();
        self.profiles.retain(|p| p.id != pid);
        self.secrets.remove(pid);
        if self.active.as_deref() == Some(pid) {
            self.active = self.profiles.first().map(|p| p.id.clone());
        }
        before != self.profiles.len()
    }

    pub fn active_profile(&self) -> Option<&Profile> {
        self.temporary.as_ref().or_else(|| self.active.as_deref().and_then(|pid| self.get(pid)))
    }

    pub fn profiles_json(&self) -> Value {
        let active = self.active_profile().map(|p| &p.id);
        Value::Array(self.profiles.iter().chain(&self.temporary).map(|p| p.to_json(active == Some(&p.id))).collect())
    }
}

impl Profile {
    /// refreshes the fields that come from /api/3/user and reports whether anything changed
    pub fn apply_user(&mut self, user: &Value) -> bool {
        let text = |p: &str| {
            user.pointer(p).and_then(Value::as_str).map(str::trim).filter(|s| !s.is_empty()).map(str::to_string)
        };
        let before = self.clone();
        if let Some(name) = text("/FullUserName").or_else(|| text("/FullName")) {
            self.name = name;
        }
        if let Some(t) = text("/UserType") {
            self.user_type = t;
        }
        self.class_name = text("/Class/Abbrev")
            .or_else(|| text("/Class/Name"))
            .or_else(|| text("/Students/0/Class/Abbrev"))
            .or_else(|| text("/Students/0/Class/Name"));
        self.student_id = text("/Students/0/Id");
        self.students = user["Students"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|s| s.get("FullName").and_then(Value::as_str))
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();
        self.semester_id = crate::canon::actual_semester_id(user);
        *self != before
    }
}

pub fn profile_id(url: &str, user_uid: &str) -> String {
    sha256_hex(format!("{url}|{user_uid}").as_bytes())[..16].to_string()
}

pub fn is_profile_id(pid: &str) -> bool {
    pid.len() == 16 && pid.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

pub struct Vault {
    cipher: Aes256Gcm,
}

impl Vault {
    pub fn new(key: &[u8]) -> Result<Vault, String> {
        if key.len() != 32 {
            return Err(format!("data key must be 32 bytes, got {}", key.len()));
        }
        let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| e.to_string())?;
        Ok(Vault { cipher })
    }

    pub fn seal(&self, pid: &str, field: &str, plain: &str) -> String {
        let nonce: [u8; 12] = random_bytes();
        let aad = format!("baka|{pid}|{field}");
        let ct = self
            .cipher
            .encrypt(Nonce::from_slice(&nonce), Payload { msg: plain.as_bytes(), aad: aad.as_bytes() })
            .expect("aes-gcm encryption cannot fail for in-memory buffers");
        let mut out = nonce.to_vec();
        out.extend_from_slice(&ct);
        STANDARD.encode(out)
    }

    pub fn open(&self, pid: &str, field: &str, sealed: &str) -> Option<String> {
        let raw = STANDARD.decode(sealed).ok()?;
        if raw.len() < 12 + 16 {
            return None;
        }
        let (nonce, ct) = raw.split_at(12);
        let aad = format!("baka|{pid}|{field}");
        let plain = self.cipher.decrypt(Nonce::from_slice(nonce), Payload { msg: ct, aad: aad.as_bytes() }).ok()?;
        String::from_utf8(plain).ok()
    }
}
