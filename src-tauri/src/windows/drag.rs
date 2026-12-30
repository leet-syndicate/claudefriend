use std::{thread, time::Duration};

use tauri::{Emitter, PhysicalPosition, WebviewWindow};

use super::geometry::nearest_edge;
use super::placement::Placement;

/// Carries the window with the cursor until the button is released, then returns
/// the placement for the edge nearest to where it was dropped.
pub fn follow_cursor(window: &WebviewWindow) -> tauri::Result<Placement> {
    // The window is carried by its center, where the page draws the blob.
    let size = window.outer_size()?;
    let half = (f64::from(size.width) / 2.0, f64::from(size.height) / 2.0);
    let mut cursor = window.cursor_position()?;
    while button_down() {
        cursor = window.cursor_position()?;
        window.set_position(PhysicalPosition::new(cursor.x - half.0, cursor.y - half.1))?;
        // Lets the blob trail behind the motion.
        window.emit_to("island", "island-drag", (cursor.x, cursor.y))?;
        thread::sleep(Duration::from_millis(10));
    }

    let monitor = match window.monitor_from_point(cursor.x, cursor.y)? {
        Some(m) => m,
        None => window
            .current_monitor()?
            .ok_or(tauri::Error::WindowNotFound)?,
    };
    let area = monitor.work_area();
    let (left, top) = (f64::from(area.position.x), f64::from(area.position.y));
    let (width, height) = (f64::from(area.size.width), f64::from(area.size.height));
    let edge = nearest_edge((cursor.x - left, cursor.y - top), (width, height));

    let along = match edge {
        super::placement::Edge::Top | super::placement::Edge::Bottom => (cursor.x - left) / width,
        _ => (cursor.y - top) / height,
    };
    Ok(Placement {
        edge,
        along: along.clamp(0.0, 1.0),
        monitor: monitor.name().cloned(),
    })
}

/// The primary mouse button, which is the right one physically if the user swapped them.
#[cfg(windows)]
fn button_down() -> bool {
    use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON, VK_RBUTTON};
    use windows::Win32::UI::WindowsAndMessaging::{GetSystemMetrics, SM_SWAPBUTTON};

    unsafe {
        let swapped = GetSystemMetrics(SM_SWAPBUTTON) != 0;
        let key = if swapped { VK_RBUTTON } else { VK_LBUTTON };
        GetAsyncKeyState(i32::from(key.0)) < 0
    }
}

#[cfg(not(windows))]
fn button_down() -> bool {
    false
}
