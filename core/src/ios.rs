use std::ffi::{CStr, CString, c_char};
use std::panic::catch_unwind;
use std::ptr;

// the caller owns each reply until baka_free
fn reply(f: impl FnOnce() -> Option<String> + std::panic::UnwindSafe) -> *mut c_char {
    catch_unwind(f)
        .ok()
        .flatten()
        .and_then(|s| CString::new(s).ok())
        .map_or(ptr::null_mut(), CString::into_raw)
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn baka_init(dir: *const c_char, key: *const u8, len: usize) -> *mut c_char {
    if dir.is_null() || key.is_null() || len != 32 {
        return ptr::null_mut();
    }
    reply(|| {
        let dir = unsafe { CStr::from_ptr(dir) }.to_str().ok()?;
        let key = unsafe { std::slice::from_raw_parts(key, len) };
        Some(crate::init(dir, key))
    })
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn baka_handle(bytes: *const u8, len: usize) -> *mut c_char {
    if bytes.is_null() || len > isize::MAX as usize {
        return ptr::null_mut();
    }
    reply(|| {
        let input = unsafe { std::slice::from_raw_parts(bytes, len) };
        Some(crate::handle(std::str::from_utf8(input).ok()?))
    })
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn baka_free(s: *mut c_char) {
    if !s.is_null() {
        drop(unsafe { CString::from_raw(s) });
    }
}

#[cfg(target_abi = "sim")]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn baka_simulate(dir: *const c_char, map: *const c_char, key: *const u8, len: usize) -> bool {
    use crate::http::FixtureTransport;
    use std::path::Path;

    if dir.is_null() || map.is_null() || key.is_null() || len != 32 {
        return false;
    }
    catch_unwind(|| {
        let dir = unsafe { CStr::from_ptr(dir) }.to_str().ok()?;
        let map = unsafe { CStr::from_ptr(map) }.to_str().ok()?;
        let key = unsafe { std::slice::from_raw_parts(key, len) };
        let transport = FixtureTransport::from_map_file(Path::new(map), None).ok()?;
        let core = crate::Core::new(dir, key, Box::new(transport)).ok()?;
        *crate::GLOBAL.write().ok()? = Some(std::sync::Arc::new(core));
        Some(())
    })
    .is_ok_and(|r| r.is_some())
}
