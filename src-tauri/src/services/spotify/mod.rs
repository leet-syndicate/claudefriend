//! Spotify by voice. Pause and skip use Windows' media controls (no login); playing something by
//! name uses Spotify's Web API after the user has connected their account.

pub mod auth;
mod media;
mod web;

use tauri::AppHandle;

use crate::services::settings;

/// `command` is "action<TAB>query" from the engine. Blocking.
pub fn run(app: &AppHandle, command: &str) -> Result<(), String> {
    let s = settings::load(&settings::path(app)?).dictation;
    if !s.spotify_commands {
        return Ok(());
    }
    match command.split_once('\t').unwrap_or((command, "")) {
        (kind @ ("song" | "playlist"), query) => {
            web::play(&auth::token(&s.spotify_client_id)?, kind, query)
        }
        (action, _) => media::control(action),
    }
}

/// Opens a web address or app link with Windows' default handler.
fn open(target: &str) -> Result<(), String> {
    std::process::Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", target])
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}
