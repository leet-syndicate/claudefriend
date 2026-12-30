use tauri::{Monitor, PhysicalPosition, PhysicalSize, WebviewWindow};

use super::geometry::origin;
use super::placement::{Edge, Placement};

/// Logical window sizes: top/bottom (as in tauri.conf.json), and on the sides, tall enough for the strip.
const FLAT: (f64, f64) = (452.0, 160.0);
const SIDE: (f64, f64) = (420.0, 212.0);

/// Sticks the window to its edge of the saved monitor (else the current, else the primary one).
/// Uses the work area, so the taskbar is never covered. All math is in physical pixels.
pub fn place(window: &WebviewWindow, placement: &Placement) -> tauri::Result<()> {
    let saved = window
        .available_monitors()?
        .into_iter()
        .find(|m| placement.monitor.is_some() && m.name() == placement.monitor.as_ref());
    let monitor: Monitor = match saved.or(window.current_monitor()?) {
        Some(m) => m,
        None => window
            .primary_monitor()?
            .ok_or(tauri::Error::WindowNotFound)?,
    };

    let (w, h) = match placement.edge {
        Edge::Top | Edge::Bottom => FLAT,
        Edge::Left | Edge::Right => SIDE,
    };
    let scale = monitor.scale_factor();
    let size = ((w * scale).round(), (h * scale).round());
    let area = monitor.work_area();
    let bounds = (f64::from(area.size.width), f64::from(area.size.height));
    let (x, y) = origin(placement.edge, placement.along, bounds, size);
    let pos = PhysicalPosition::new(
        area.position.x + x.round() as i32,
        area.position.y + y.round() as i32,
    );
    let size = PhysicalSize::new(size.0 as u32, size.1 as u32);
    set_bounds(window, pos, size)?;
    // Again: arriving on a monitor with another DPI makes Windows rescale the first one.
    set_bounds(window, pos, size)
}

/// Moves and resizes in one call so the window never shows an intermediate frame.
#[cfg(windows)]
fn set_bounds(
    window: &WebviewWindow,
    pos: PhysicalPosition<i32>,
    size: PhysicalSize<u32>,
) -> tauri::Result<()> {
    use windows::Win32::UI::WindowsAndMessaging::{SetWindowPos, SWP_NOACTIVATE, SWP_NOZORDER};

    let hwnd = window.hwnd()?;
    unsafe {
        SetWindowPos(
            hwnd,
            None,
            pos.x,
            pos.y,
            size.width as i32,
            size.height as i32,
            SWP_NOZORDER | SWP_NOACTIVATE,
        )
    }
    .map_err(|e| tauri::Error::Anyhow(e.into()))
}

#[cfg(not(windows))]
fn set_bounds(
    window: &WebviewWindow,
    pos: PhysicalPosition<i32>,
    size: PhysicalSize<u32>,
) -> tauri::Result<()> {
    window.set_size(size)?;
    window.set_position(pos)
}
