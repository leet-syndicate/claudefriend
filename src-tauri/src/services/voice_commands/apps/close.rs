use std::process::Command;

pub(super) fn close(process: &str) -> Result<(), String> {
    // Exact process name only, never ours: a prefix match on a misheard word would kill unrelated apps.
    if process.len() < 3 || process.eq_ignore_ascii_case("claudefriend") {
        return Err(format!("refusing to close {process}"));
    }
    // shortcut: kills the app's processes outright (apps that minimize to the tray would ignore a polite close).
    let mut cmd = Command::new("powershell.exe");
    cmd.args([
        "-NoProfile",
        "-Command",
        &format!("Get-Process -ErrorAction SilentlyContinue | Where-Object {{ $_.ProcessName -eq '{process}' }} | Stop-Process -Force"),
    ]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    cmd.spawn().map(|_| ()).map_err(|e| e.to_string())
}
