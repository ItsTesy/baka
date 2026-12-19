use std::panic::{AssertUnwindSafe, catch_unwind};

use jni::JNIEnv;
use jni::objects::{JByteArray, JClass, JString};
use jni::sys::jstring;
use serde_json::json;

fn to_java(env: &mut JNIEnv, out: &str) -> jstring {
    if env.exception_check().unwrap_or(false) {
        let _ = env.exception_clear();
    }
    match env.new_string(out) {
        Ok(s) => s.into_raw(),
        Err(_) => std::ptr::null_mut(),
    }
}

fn failure(msg: &str) -> String {
    json!({"ok": false, "error": msg}).to_string()
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_sh_tesy_baka_Core_init<'l>(
    mut env: JNIEnv<'l>,
    _class: JClass<'l>,
    data_dir: JString<'l>,
    key: JByteArray<'l>,
) -> jstring {
    let out = catch_unwind(AssertUnwindSafe(|| {
        let dir: String = match env.get_string(&data_dir) {
            Ok(s) => s.into(),
            Err(e) => return failure(&format!("bad dataDir: {e}")),
        };
        let key = match env.convert_byte_array(&key) {
            Ok(k) => k,
            Err(e) => return failure(&format!("bad key: {e}")),
        };
        crate::init(&dir, &key)
    }))
    .unwrap_or_else(|_| failure("panic in init"));
    to_java(&mut env, &out)
}

#[unsafe(no_mangle)]
pub extern "system" fn Java_sh_tesy_baka_Core_handle<'l>(
    mut env: JNIEnv<'l>,
    _class: JClass<'l>,
    cmd: JString<'l>,
) -> jstring {
    let out = catch_unwind(AssertUnwindSafe(|| {
        let cmd: String = match env.get_string(&cmd) {
            Ok(s) => s.into(),
            Err(e) => return failure(&format!("bad command string: {e}")),
        };
        crate::handle(&cmd)
    }))
    .unwrap_or_else(|_| failure("panic in handle"));
    to_java(&mut env, &out)
}
