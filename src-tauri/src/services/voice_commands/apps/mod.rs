mod close;
mod open;

use close::close;
use open::open;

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
        "vs code" | "vscode" | "visual studio code" | "code" => {
            ("visual studio code".into(), "Code".into())
        }
        "chrome" | "google chrome" => ("google chrome".into(), "chrome".into()),
        other => (other.into(), other.replace(' ', "")),
    }
}
