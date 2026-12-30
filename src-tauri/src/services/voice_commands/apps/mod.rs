mod close;
mod known;
mod open;
mod smart;

use tauri::AppHandle;

use crate::services::dictation::{emit, DictationState};
use crate::services::settings;
use close::close;
use open::open;

/// "open_app" / "close_app" from the engine; `spoken` is lowercase text such as "vs code".
pub fn run(app: &AppHandle, kind: &str, spoken: &str) {
    // Only letters, digits and spaces survive: the name ends up in a PowerShell command.
    let name: String = spoken
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == ' ')
        .collect();
    let (shortcut, process) = alias(name.trim());
    let advanced = settings::path(app)
        .map(|path| settings::load(&path).dictation)
        .ok()
        .filter(|d| d.advanced_commands);
    let result = match kind {
        "open_app" => match advanced {
            Some(d) => {
                // Own thread: asking the AI must not stall the engine's output, or its pings.
                let app = app.clone();
                std::thread::spawn(move || report(&app, smart::open(&app, &d, &shortcut)));
                return;
            }
            None => open(&shortcut),
        },
        "close_app" => close(&process),
        _ => Err(format!("unknown app command {kind}")),
    };
    report(app, result);
}

/// A failed command shows on the island instead of doing nothing.
fn report(app: &AppHandle, result: Result<(), String>) {
    if let Err(message) = result {
        eprintln!("voice command failed: {message}");
        emit(app, DictationState::Error { message });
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
