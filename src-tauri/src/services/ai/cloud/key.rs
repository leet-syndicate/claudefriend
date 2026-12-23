//! API keys live in Windows Credential Manager, one per address, never in the settings file.

use windows::core::{PCWSTR, PWSTR};
use windows::Win32::Security::Credentials::{
    CredDeleteW, CredFree, CredReadW, CredWriteW, CREDENTIALW, CRED_PERSIST_LOCAL_MACHINE,
    CRED_TYPE_GENERIC,
};

fn target(url: &str) -> Vec<u16> {
    format!("ClaudeFriend:{url}\0").encode_utf16().collect()
}

pub fn read(url: &str) -> Option<String> {
    let name = target(url);
    let mut found = std::ptr::null_mut();
    unsafe {
        CredReadW(PCWSTR(name.as_ptr()), CRED_TYPE_GENERIC, None, &mut found).ok()?;
        let c = &*found;
        let bytes = std::slice::from_raw_parts(c.CredentialBlob, c.CredentialBlobSize as usize);
        let key = String::from_utf8(bytes.to_vec()).ok();
        CredFree(found.cast());
        key
    }
}

/// An empty key removes the stored one.
pub fn write(url: &str, key: &str) -> Result<(), String> {
    let mut name = target(url);
    let fail = |e: windows::core::Error| format!("Couldn't store the key: {e}");
    if key.is_empty() {
        let _ = unsafe { CredDeleteW(PCWSTR(name.as_ptr()), CRED_TYPE_GENERIC, None) };
        return Ok(());
    }
    let mut blob = key.as_bytes().to_vec();
    let credential = CREDENTIALW {
        Type: CRED_TYPE_GENERIC,
        TargetName: PWSTR(name.as_mut_ptr()),
        CredentialBlobSize: blob.len() as u32,
        CredentialBlob: blob.as_mut_ptr(),
        Persist: CRED_PERSIST_LOCAL_MACHINE,
        ..Default::default()
    };
    unsafe { CredWriteW(&credential, 0) }.map_err(fail)
}

#[cfg(test)]
mod tests {
    #[test]
    fn stores_and_forgets_a_key() {
        let url = "https://claudefriend.test.invalid";
        super::write(url, "secret-123").unwrap();
        assert_eq!(super::read(url).as_deref(), Some("secret-123"));
        super::write(url, "").unwrap();
        assert!(super::read(url).is_none());
    }
}
