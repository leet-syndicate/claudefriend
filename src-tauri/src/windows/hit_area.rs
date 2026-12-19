use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use tauri::WebviewWindow;

/// Logical size of the visible pill (flares included), shared with the poller.
#[derive(Clone, Default)]
pub struct HitArea(Arc<Mutex<(f64, f64)>>);

impl HitArea {
    pub fn set(&self, width: f64, height: f64) {
        *self.0.lock().unwrap_or_else(|e| e.into_inner()) = (width, height);
    }

    fn get(&self) -> (f64, f64) {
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

/// The pill is horizontally centered and flush with the window's top edge.
fn cursor_inside(window: &WebviewWindow, (width, height): (f64, f64)) -> Option<bool> {
    let cursor = window.cursor_position().ok()?;
    let pos = window.outer_position().ok()?;
    let size = window.outer_size().ok()?;
    let scale = window.scale_factor().ok()?;

    let x = (cursor.x - f64::from(pos.x)) / scale;
    let y = (cursor.y - f64::from(pos.y)) / scale;
    let left = (f64::from(size.width) / scale - width) / 2.0;
    Some(x >= left && x <= left + width && y >= 0.0 && y <= height)
}
