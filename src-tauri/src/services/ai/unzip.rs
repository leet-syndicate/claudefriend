use std::path::{Path, PathBuf};
use std::process::Command;

/// Windows ships `tar`, which reads zip files.
pub fn unzip(zip: &Path, into: &Path) -> Result<(), String> {
    let windows = std::env::var("SystemRoot").unwrap_or_else(|_| r"C:\Windows".into());
    let mut command = Command::new(PathBuf::from(windows).join(r"System32\tar.exe"));
    command.arg("-xf").arg(zip).arg("-C").arg(into);
    #[cfg(windows)]
    std::os::windows::process::CommandExt::creation_flags(&mut command, 0x0800_0000);
    match command.status() {
        Ok(status) if status.success() => Ok(()),
        _ => Err("Couldn't unpack the AI runtime".into()),
    }
}
