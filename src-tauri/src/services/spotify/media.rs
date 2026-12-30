//! Play, pause and skip through Windows' media controls, aimed at Spotify only.

use windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager as Manager;
use windows::Win32::System::WinRT::{RoInitialize, RO_INIT_MULTITHREADED};

pub(super) fn control(action: &str) -> Result<(), String> {
    // An "already initialized" error is fine.
    let _ = unsafe { RoInitialize(RO_INIT_MULTITHREADED) };
    let fail = |e: windows::core::Error| format!("Couldn't control Spotify: {e}");
    let sessions = Manager::RequestAsync()
        .and_then(|op| op.join())
        .and_then(|manager| manager.GetSessions())
        .map_err(fail)?;
    let spotify = sessions.into_iter().find(|session| {
        session
            .SourceAppUserModelId()
            .is_ok_and(|id| id.to_string().to_lowercase().contains("spotify"))
    });
    let Some(session) = spotify else {
        return match action {
            "resume" => super::open("spotify:"),
            _ => Err("Spotify isn't running".into()),
        };
    };
    match action {
        "pause" => session.TryPauseAsync(),
        "resume" => session.TryPlayAsync(),
        "next" => session.TrySkipNextAsync(),
        "previous" => session.TrySkipPreviousAsync(),
        _ => return Err(format!("unknown Spotify command {action}")),
    }
    .and_then(|op| op.join())
    .map(|_| ())
    .map_err(fail)
}
