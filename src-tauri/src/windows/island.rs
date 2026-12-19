use tauri::{PhysicalPosition, PhysicalSize, WebviewWindow};

/// Resizes the window (logical px, if given) and pins it to the top-center of
/// its current monitor, falling back to the primary one. DPI-aware: all
/// placement math is done in physical pixels.
pub fn place_top_center(window: &WebviewWindow, size: Option<(f64, f64)>) -> tauri::Result<()> {
    let monitor = match window.current_monitor()? {
        Some(m) => m,
        None => window
            .primary_monitor()?
            .ok_or(tauri::Error::WindowNotFound)?,
    };

    let current = window.outer_size()?;
    let (width, height) = match size {
        Some((w, h)) => {
            let scale = monitor.scale_factor();
            ((w * scale).round() as u32, (h * scale).round() as u32)
        }
        None => (current.width, current.height),
    };

    let origin = monitor.position();
    let x = origin.x + (monitor.size().width as i32 - width as i32) / 2;
    set_bounds(
        window,
        PhysicalPosition::new(x, origin.y),
        PhysicalSize::new(width, height),
    )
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
