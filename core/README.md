# baka-core

Rust core of Baka: API client, tokens, accounts, offline cache, settings, sync diff and widget data.
The same crate runs on the phone through JNI (`libbaka_core.so`) and on the desktop as `baka-dev`.

## Build

```
cargo test
cargo clippy --all-targets
cargo run --features dev --bin baka-dev -- serve
RUSTFLAGS="-C link-arg=-Wl,-z,max-page-size=16384" cargo ndk -t arm64-v8a --platform 33 build --release
```

## Dependencies

Deps are kept small: `ureq` (rustls only, ring + webpki-roots, no OpenSSL or aws-lc), `serde`, `serde_json`, `aes-gcm`, `sha2`, `base64`, `getrandom`, `jni` on android, and `tiny_http` + `rpassword` behind the `dev` feature. Multipart, form encoding, percent decoding and date math are done by hand.

## Commands

Input is `{"cmd": "<name>", ...}`. Async bridge methods return JSON objects, sync bridge methods
return exactly what the Java bridge returns, so Java passes the string through unchanged:

| cmd | fields | output |
|---|---|---|
| `call` | `method`, `path`, `body` (string or JSON), `opts` (string or object `{cache, form}`) | `{ok,status,body,ts,fromCache,offline,authRequired,error}` |
| `peek` | `method`, `path`, `body` | `""` or `{ts,body}` |
| `publicGet` | `url` | `{ok,status,body,error}` plus `ts`, and `fromCache`/`offline` when served from the offline copy |
| `login` | `url`, `username`, `password`, optional `schoolName` (directory name, used when the server only sends the placeholder) | `{ok:true,profile}` or `{ok:false,error,message}` |
| `profiles` | | JSON array of profiles |
| `activeProfile` | | profile JSON or `""` |
| `switchProfile` | `pid` | `true` / `false` |
| `removeProfile` | `pid` | `true` |
| `settings` | | merged settings object |
| `setSetting` | `key` and `value` (JSON value) or `valueJson` (string); `null` resets to the default | `{ok}` or `{ok:false,error}` |
| `setThemeColors` | `colors` (object or JSON string) | `{ok}` |
| `download` | `path`, `filename` (fallback when the server sends no name) | `{ok,file,name,mime,size,error}` |
| `upload` | `path`, `file` (absolute path), `name`, `mime` | call result plus `name`, `size`, `mime` |
| `sync` | optional `now` | `{ok,notifications,widgetChanged,error}` |
| `widget` | optional `now` | widget rows |
| `lessons` | optional `now` | `{rows:[{day,start,end,subject,abbrev,room,changed}]}` for today and tomorrow, cache only (launcher provider) |

Profile JSON: `id,url,username,name,className,userType,schoolName,studentId,active` plus
`apiVersion` and `authRequired`.

## Notes

Only `/api/3/...` paths go out (query allowed). Dot segments (also percent-encoded), empty segments,
backslashes, fragments, control characters and broken `%` escapes are refused. Existing `%XX` escapes
are left alone and only bytes that are illegal in a URL get encoded, so ids from `encodeURIComponent`
are not encoded twice. The cache key uses the path exactly as given. `central:/api/v1/...` goes to the
emergency service (`http::CENTRAL_BASE`), only for the calls listed in `CENTRAL_CALLS`.

Cache files live at `cache/<pid>/<sha256("METHOD path\nbody")>.json`. They are written on 2xx when
`cache` is on, which is the default for GET and the read-only Komens list POSTs. Network errors,
timeouts, 5xx and the offline switch fall back to the cache with `fromCache` and `offline` set. 4xx
never touches it.

The access token stays in memory and is treated as expired 30 s early. A 401 triggers a refresh (the
rotated token is saved to `accounts.json` before the new access token is used) and a retry, then a
password re-login and another retry, then `authRequired`. If the stored password gets `invalid_grant`
the profile is marked `authRequired` and the password is not tried again until the user logs in.
Refresh and re-login hold a per-profile lock, and a thread that waited on it reuses the new token.

Password and refresh token are sealed with AES-256-GCM, a random 96-bit nonce per value, profile id
and field name as associated data, stored as base64 of nonce + ciphertext.

HTTP timeouts are 15 s connect, 30 s for the response head and 30 s for the body. HTTPS only, redirects
too, at most 5 of them, `Authorization` kept only on same-host redirects. Status codes are not errors.
Bodies up to 64 MB.

Fixture keys are `"<METHOD> <path>"` or `"<METHOD> <path> <sha256(body) hex>"` (tried first), with the
path starting at the first `/api` segment. Entries are `{status, file, contentType}` or carry an inline
`body`, and files holding `{"_status","_body"}` (how non-200 answers are dumped) get unwrapped. Unknown
requests get 404 `{"Message":"fixture missing"}`, `POST /api/login` without an entry gets made up
tokens, and writes are appended to the writes log and answered 200 (attachment upload and concept save
return a string id, the rest an empty body).
