#[path = "baka_dev/index.rs"]
mod index;
#[path = "baka_dev/serve.rs"]
mod serve;

use std::fs::{self, OpenOptions};
use std::io::{self, BufRead, Write};
use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use baka_core::Core;
use serde_json::{Value, json};

const USAGE: &str = "usage:
  baka-dev serve [--fixtures [DIR]] [--role parent|controller|teacher] [--port 8795] [--data DIR] [--assets DIR]
  baka-dev login [--data DIR]
  baka-dev index-fixtures [DIR]

serve without --fixtures or --role talks to the real school server using the profile stored by
`baka-dev login` (data dir ~/.local/share/baka-dev). Writes are refused there unless BAKA_ALLOW_WRITE=1.";

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let result = match args.first().map(String::as_str) {
        Some("serve") => serve_cmd(&args[1..]),
        Some("login") => login_cmd(&args[1..]),
        Some("index-fixtures") => index_cmd(&args[1..]),
        Some("-h" | "--help" | "help") => {
            println!("{USAGE}");
            Ok(())
        }
        _ => Err(USAGE.to_string()),
    };
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("{e}");
            ExitCode::FAILURE
        }
    }
}

pub fn repo_root() -> PathBuf {
    let core = Path::new(env!("CARGO_MANIFEST_DIR"));
    core.parent().map(Path::to_path_buf).unwrap_or_else(|| core.to_path_buf())
}

pub fn fixtures_root() -> PathBuf {
    repo_root().join("dev").join("fixtures")
}

fn data_home() -> PathBuf {
    if let Some(x) = std::env::var_os("XDG_DATA_HOME").filter(|v| !v.is_empty()) {
        return PathBuf::from(x);
    }
    let home = std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."));
    home.join(".local").join("share")
}

fn live_data_dir() -> PathBuf {
    data_home().join("baka-dev")
}

struct Opts {
    flags: Vec<(String, Option<String>)>,
    positional: Vec<String>,
}

impl Opts {
    fn parse(args: &[String], known: &[&str], optional_value: &[&str]) -> Result<Opts, String> {
        let mut flags = Vec::new();
        let mut positional = Vec::new();
        let mut i = 0;
        while i < args.len() {
            let a = &args[i];
            if let Some(name) = a.strip_prefix("--") {
                let (name, inline) = match name.split_once('=') {
                    Some((n, v)) => (n, Some(v.to_string())),
                    None => (name, None),
                };
                if !known.contains(&name) {
                    return Err(format!("unknown option --{name}\n\n{USAGE}"));
                }
                let value = match inline {
                    Some(v) => Some(v),
                    None => match args.get(i + 1) {
                        Some(next) if !next.starts_with("--") => {
                            i += 1;
                            Some(next.clone())
                        }
                        _ if optional_value.contains(&name) => None,
                        _ => return Err(format!("--{name} needs a value")),
                    },
                };
                flags.push((name.to_string(), value));
            } else {
                positional.push(a.clone());
            }
            i += 1;
        }
        Ok(Opts { flags, positional })
    }

    fn has(&self, name: &str) -> bool {
        self.flags.iter().any(|(n, _)| n == name)
    }

    fn value(&self, name: &str) -> Option<&str> {
        self.flags.iter().rev().find(|(n, _)| n == name).and_then(|(_, v)| v.as_deref())
    }
}

fn serve_cmd(args: &[String]) -> Result<(), String> {
    let o = Opts::parse(args, &["fixtures", "role", "port", "data", "assets"], &["fixtures"])?;
    if !o.positional.is_empty() {
        return Err(format!("unexpected argument {}\n\n{USAGE}", o.positional[0]));
    }
    let port = match o.value("port") {
        Some(p) => p.parse::<u16>().map_err(|_| format!("bad port {p}"))?,
        None => 8795,
    };
    let role = o.value("role").map(str::to_string);
    if let Some(r) = &role {
        if r.is_empty() || !r.bytes().all(|b| b.is_ascii_lowercase() || b == b'-' || b == b'_') {
            return Err(format!("bad role name {r}"));
        }
    }
    let fixtures = match (&role, o.has("fixtures")) {
        (Some(r), _) => {
            let base = o.value("fixtures").map(PathBuf::from).unwrap_or_else(fixtures_root);
            let dir = base.join("roles").join(if r == "controller" { "parent" } else { r });
            if !dir.is_dir() {
                return Err(format!("no role fixtures at {}", dir.display()));
            }
            Some(dir)
        }
        (None, true) => Some(o.value("fixtures").map(PathBuf::from).unwrap_or_else(fixtures_root)),
        (None, false) => None,
    };
    let data = match o.value("data") {
        Some(d) => PathBuf::from(d),
        None => match (&role, &fixtures) {
            (Some(r), _) => data_home().join(format!("baka-dev-role-{r}")),
            (None, Some(_)) => data_home().join("baka-dev-fixtures"),
            (None, None) => live_data_dir(),
        },
    };
    let assets = o.value("assets").map(PathBuf::from).unwrap_or_else(|| repo_root().join("assets"));
    if !assets.join("index.html").is_file() {
        return Err(format!("no index.html in {}", assets.display()));
    }
    serve::run(serve::Config { fixtures, role, port, data, assets })
}

fn login_cmd(args: &[String]) -> Result<(), String> {
    let o = Opts::parse(args, &["data"], &[])?;
    let data = o.value("data").map(PathBuf::from).unwrap_or_else(live_data_dir);
    let key = load_key(&data)?;
    let core = Core::with_http(&data, &key)?;

    let url = prompt("Adresa školy: ")?;
    let url = url.trim().to_string();
    if url.is_empty() {
        return Err("no school url".into());
    }
    let username = prompt("Uživatelské jméno: ")?;
    let password = rpassword::prompt_password("Heslo: ").map_err(|e| format!("cannot read password: {e}"))?;

    let out = core.handle(&json!({"cmd": "login", "url": url, "username": username.trim(), "password": password}).to_string());
    let v: Value = serde_json::from_str(&out).map_err(|e| format!("bad core answer: {e}"))?;
    if v["ok"].as_bool() != Some(true) {
        return Err(format!(
            "login failed: {} {}",
            v["error"].as_str().unwrap_or("?"),
            v["message"].as_str().unwrap_or("")
        ));
    }
    let p = &v["profile"];
    println!(
        "logged in: profile {} ({}) stored in {}",
        p["id"].as_str().unwrap_or("?"),
        p["userType"].as_str().unwrap_or("?"),
        data.display()
    );
    Ok(())
}

fn index_cmd(args: &[String]) -> Result<(), String> {
    let o = Opts::parse(args, &[], &[])?;
    let dir = o.positional.first().map(PathBuf::from).unwrap_or_else(fixtures_root);
    let today = &baka_core::local_now()[..10];
    for (path, report) in index::build_all(&dir, today)? {
        report.print(&path);
    }
    Ok(())
}

fn prompt(label: &str) -> Result<String, String> {
    print!("{label}");
    io::stdout().flush().map_err(|e| e.to_string())?;
    let mut line = String::new();
    let n = io::stdin().lock().read_line(&mut line).map_err(|e| format!("cannot read input: {e}"))?;
    if n == 0 {
        return Err("input closed".into());
    }
    Ok(line.trim_end_matches(['\r', '\n']).to_string())
}

/// 32 byte data key in DIR/key created once with mode 0600
pub fn load_key(dir: &Path) -> Result<[u8; 32], String> {
    fs::create_dir_all(dir).map_err(|e| format!("cannot create {}: {e}", dir.display()))?;
    let _ = fs::set_permissions(dir, fs::Permissions::from_mode(0o700));
    let path = dir.join("key");
    match fs::read(&path) {
        Ok(bytes) => {
            let key: [u8; 32] = bytes.as_slice().try_into().map_err(|_| {
                format!("{} has {} bytes instead of 32 (delete it to start over, stored logins are lost)", path.display(), bytes.len())
            })?;
            let mode = fs::metadata(&path).map(|m| m.permissions().mode() & 0o777).unwrap_or(0o600);
            if mode != 0o600 {
                fs::set_permissions(&path, fs::Permissions::from_mode(0o600))
                    .map_err(|e| format!("cannot chmod {}: {e}", path.display()))?;
            }
            Ok(key)
        }
        Err(e) if e.kind() == io::ErrorKind::NotFound => {
            let mut key = [0u8; 32];
            getrandom::fill(&mut key).map_err(|e| format!("no random source: {e}"))?;
            let mut f = OpenOptions::new()
                .write(true)
                .create_new(true)
                .mode(0o600)
                .open(&path)
                .map_err(|e| format!("cannot create {}: {e}", path.display()))?;
            f.write_all(&key).and_then(|_| f.sync_all()).map_err(|e| format!("cannot write {}: {e}", path.display()))?;
            Ok(key)
        }
        Err(e) => Err(format!("cannot read {}: {e}", path.display())),
    }
}
