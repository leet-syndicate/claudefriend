use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

/// "open_app" / "close_app" from the engine; `spoken` is lowercase text such as "vs code".
pub fn run(kind: &str, spoken: &str) {
    // Only letters, digits and spaces survive: the name ends up in a PowerShell command.
    let name: String = spoken
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == ' ')
        .collect();
    let (shortcut, process) = alias(name.trim());
    let result = match kind {
        "open_app" => open(&shortcut),
        "close_app" => close(&process),
        _ => Err(format!("unknown app command {kind}")),
    };
    if let Err(e) = result {
        eprintln!("voice command failed: {e}");
    }
}

/// (Start Menu shortcut name, process name) for names Whisper spells differently from the app.
fn alias(name: &str) -> (String, String) {
    match name {
        "vs code" | "vscode" | "visual studio code" | "code" => ("visual studio code".into(), "Code".into()),
        "chrome" | "google chrome" => ("google chrome".into(), "chrome".into()),
        other => (other.into(), other.replace(' ', "")),
    }
}

fn open(name: &str) -> Result<(), String> {
    let mut roots = Vec::new();
    for var in ["ProgramData", "APPDATA"] {
        if let Ok(base) = std::env::var(var) {
            roots.push(PathBuf::from(base).join(r"Microsoft\Windows\Start Menu\Programs"));
        }
    }
    let search = |name: &str| {
        let mut found = Vec::new();
        for root in &roots {
            collect(root, name, 4, &mut found);
        }
        found
    };
    let mut found = search(name);
    // Whisper mishears ("goggle chrome"): fall back to the last word alone, then the others.
    for word in name.split(' ').rev().filter(|w| w.len() >= 4) {
        if !found.is_empty() {
            break;
        }
        found = search(word);
    }
    // Exact name first, then the shortest ("Discord" beats "Discord PTB Updater").
    found.sort_by_key(|(stem, _)| (stem != name, stem.len()));
    let (_, path) = found.first().ok_or(format!("no app named {name}"))?;
    Command::new("explorer.exe")
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn collect(dir: &Path, name: &str, depth: u8, out: &mut Vec<(String, PathBuf)>) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            if depth > 0 {
                collect(&path, name, depth - 1, out);
            }
        } else if path.extension().is_some_and(|e| e.eq_ignore_ascii_case("lnk")) {
            let stem = path.file_stem().unwrap_or_default().to_string_lossy().to_lowercase();
            if stem.contains(name) && !stem.contains("uninstall") {
                out.push((stem, path));
            }
        }
    }
}

fn close(process: &str) -> Result<(), String> {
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
