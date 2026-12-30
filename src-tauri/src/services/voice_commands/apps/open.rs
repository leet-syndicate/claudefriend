use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

pub(super) fn open(name: &str) -> Result<(), String> {
    let found = candidates(name);
    let (_, path) = found.first().ok_or(format!("no app named {name}"))?;
    launch(path)
}

pub(super) fn launch(path: &Path) -> Result<(), String> {
    Command::new("explorer.exe")
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Start Menu shortcuts that could be `name`, best first.
pub(super) fn candidates(name: &str) -> Vec<(String, PathBuf)> {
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
    found
}

fn collect(dir: &Path, name: &str, depth: u8, out: &mut Vec<(String, PathBuf)>) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            if depth > 0 {
                collect(&path, name, depth - 1, out);
            }
        } else if path
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("lnk"))
        {
            let stem = path
                .file_stem()
                .unwrap_or_default()
                .to_string_lossy()
                .to_lowercase();
            if stem.contains(name) && !stem.contains("uninstall") {
                out.push((stem, path));
            }
        }
    }
}
