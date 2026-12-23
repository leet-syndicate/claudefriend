use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use sha2::{Digest, Sha256};

use super::catalog::Asset;

pub const CANCELLED: &str = "Download cancelled";

/// Streams to a `.part` file; only a complete file with the right checksum gets the real name.
pub fn fetch(
    asset: &Asset,
    target: &Path,
    cancel: &AtomicBool,
    progress: &mut dyn FnMut(u64),
) -> Result<(), String> {
    let fail = |e: &dyn std::fmt::Display| format!("Download failed: {e}");
    fs::create_dir_all(target.parent().ok_or("Bad download path")?).map_err(|e| fail(&e))?;
    // The blocking client gives up after 30 s by default, far too short for these files.
    let mut response = reqwest::blocking::Client::builder()
        .connect_timeout(Duration::from_secs(30))
        .timeout(None)
        .build()
        .and_then(|client| client.get(asset.url).send())
        .and_then(|r| r.error_for_status())
        .map_err(|e| fail(&e))?;
    let part = target.with_extension("part");
    let mut file = File::create(&part).map_err(|e| fail(&e))?;
    let (mut hash, mut done, mut buffer) = (Sha256::new(), 0u64, vec![0u8; 1 << 16]);
    loop {
        if cancel.load(Ordering::Relaxed) {
            drop(file);
            let _ = fs::remove_file(&part);
            return Err(CANCELLED.into());
        }
        let n = response.read(&mut buffer).map_err(|e| fail(&e))?;
        if n == 0 {
            break;
        }
        hash.update(&buffer[..n]);
        file.write_all(&buffer[..n]).map_err(|e| fail(&e))?;
        done += n as u64;
        progress(done);
    }
    drop(file);
    let digest: String = hash.finalize().iter().map(|b| format!("{b:02x}")).collect();
    if digest != asset.sha256 {
        let _ = fs::remove_file(&part);
        return Err("The downloaded file is damaged. Try again.".into());
    }
    fs::rename(&part, target).map_err(|e| fail(&e))
}
