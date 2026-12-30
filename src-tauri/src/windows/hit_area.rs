use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use tauri::WebviewWindow;

use super::geometry::on_pill;
use super::placement::Edge;

/// Logical size of the visible pill (flares included), shared with the poller.
#[derive(Clone, Default)]
pub struct HitArea(Arc<Mutex<(f64, f64, Edge)>>);

impl HitArea {
    pub fn set(&self, width: f64, height: f64) {
        let mut area = self.0.lock().unwrap_or_else(|e| e.into_inner());
        (area.0, area.1) = (width, height);
    }

    pub fn set_edge(&self, edge: Edge) {
        self.0.lock().unwrap_or_else(|e| e.into_inner()).2 = edge;
    }

    fn get(&self) -> (f64, f64, Edge) {
        *self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
}

/// Makes the transparent part of the fixed-size window click-through.
/// Windows has no per-pixel hit testing for transparent webviews, so we poll
/// the cursor and toggle `ignore_cursor_events` when it enters/leaves the pill.
pub fn spawn_click_through(window: WebviewWindow, area: HitArea) {
    thread::spawn(move || {
        let mut ignoring: Option<bool> = None;
        loop {
            thread::sleep(Duration::from_millis(30));
            let Some(inside) = cursor_inside(&window, area.get()) else {
                continue;
            };
            let ignore = !inside;
            if ignoring != Some(ignore) && window.set_ignore_cursor_events(ignore).is_ok() {
                ignoring = Some(ignore);
            }
        }
    });
}

/// The pill is flush with the window's docked edge and centered along it.
fn cursor_inside(window: &WebviewWindow, (width, height, edge): (f64, f64, Edge)) -> Option<bool> {
    let cursor = window.cursor_position().ok()?;
    let pos = window.outer_position().ok()?;
    let size = window.outer_size().ok()?;
    let scale = window.scale_factor().ok()?;

    let x = (cursor.x - f64::from(pos.x)) / scale;
    let y = (cursor.y - f64::from(pos.y)) / scale;
    let window = (
        f64::from(size.width) / scale,
        f64::from(size.height) / scale,
    );
    Some(on_pill(edge, (x, y), window, (width, height)))
}
