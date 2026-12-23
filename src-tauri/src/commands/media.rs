use std::time::Instant;

use crate::services::{devlog, media};

/// async + spawn_blocking: a plain command runs on the main thread, and waiting there for the
/// Windows media-session API (`join()`) can block the whole UI.
#[tauri::command]
pub async fn is_media_playing() -> bool {
    let started = Instant::now();
    let playing = tauri::async_runtime::spawn_blocking(media::is_media_playing)
        .await
        .unwrap_or(false);
    let ms = started.elapsed().as_millis();
    if ms > 250 {
        devlog::log(
            "media",
            format!("is_media_playing took {ms} ms (playing={playing})"),
        );
    }
    playing
}
