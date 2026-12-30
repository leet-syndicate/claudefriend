use tauri::{AppHandle, Manager, State};

use crate::windows::hit_area::HitArea;
use crate::windows::placement::{self, Edge};
use crate::windows::{drag, island};

/// Tells Rust which logical area of the fixed window is the visible pill (unrotated size).
#[tauri::command]
pub fn set_island_hit_area(area: State<HitArea>, width: f64, height: f64) {
    area.set(width, height);
}

#[tauri::command]
pub fn get_island_edge(app: AppHandle) -> Edge {
    placement::load(&app).edge
}

/// Runs for as long as the mouse button is held, so it stays off the main thread.
#[tauri::command]
pub async fn drag_island(app: AppHandle) -> Result<Edge, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let window = app
            .get_webview_window("island")
            .ok_or("island window missing")?;
        let dropped = drag::follow_cursor(&window).map_err(|e| e.to_string())?;
        island::place(&window, &dropped).map_err(|e| e.to_string())?;
        app.state::<HitArea>().set_edge(dropped.edge);
        // The island has already moved; failing to remember it only matters after a restart.
        if let Err(e) = placement::save(&app, &dropped) {
            eprintln!("island position not saved: {e}");
        }
        Ok(dropped.edge)
    })
    .await
    .map_err(|e| e.to_string())?
}
