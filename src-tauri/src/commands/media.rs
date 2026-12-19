use crate::services::media;

#[tauri::command]
pub fn is_media_playing() -> bool {
    media::is_media_playing()
}
