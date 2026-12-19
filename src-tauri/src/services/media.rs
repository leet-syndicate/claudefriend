/// True if any app (music player, browser video, ...) is reporting playback to Windows'
/// system media controls. Read-only; says nothing about what is playing.
#[cfg(windows)]
pub fn is_media_playing() -> bool {
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSessionManager as Manager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
    };
    use windows::Win32::System::WinRT::{RoInitialize, RO_INIT_MULTITHREADED};

    // Command threads are not COM-initialized; an "already initialized" error is fine.
    let _ = unsafe { RoInitialize(RO_INIT_MULTITHREADED) };

    let Ok(manager) = Manager::RequestAsync().and_then(|op| op.join()) else {
        return false;
    };
    let Ok(sessions) = manager.GetSessions() else {
        return false;
    };
    sessions.into_iter().any(|session| {
        session
            .GetPlaybackInfo()
            .and_then(|info| info.PlaybackStatus())
            .is_ok_and(|status| status == Status::Playing)
    })
}

#[cfg(not(windows))]
pub fn is_media_playing() -> bool {
    false
}
