pub mod activity;
pub mod ai;
pub mod ai_list;
pub mod capabilities;
pub mod cloud;
pub mod media;
pub mod microphones;
pub mod settings;
pub mod updates;
pub mod usage;

use tauri::State;

use crate::windows::hit_area::HitArea;

/// Tells Rust which logical area of the fixed window is the visible pill.
#[tauri::command]
pub fn set_island_hit_area(area: State<HitArea>, width: f64, height: f64) {
    area.set(width, height);
}
