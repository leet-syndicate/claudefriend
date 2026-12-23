use std::time::Duration;

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

const LABEL: &str = "settings";
const RENDER_WAIT: Duration = Duration::from_secs(4);

/// Opens the settings window, or brings the existing one forward.
/// A new window stays hidden until its page reports it rendered (`reveal`), so you never
/// see (or fail to see) a blank transparent rectangle.
pub fn open(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(LABEL) {
        window.unminimize()?;
        window.show()?;
        return window.set_focus();
    }
    let window = WebviewWindowBuilder::new(
        app,
        LABEL,
        WebviewUrl::App("index.html?view=settings".into()),
    )
    .title("ClaudeFriend Settings")
    .inner_size(980.0, 620.0)
    // No native frame: the page draws its own rounded, island-style one.
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .resizable(false)
    .visible(false)
    .center()
    .build()?;
    watch_render(window);
    Ok(())
}

/// Called by the page once it has painted its first frame.
pub fn reveal(app: &AppHandle) -> tauri::Result<()> {
    match app.get_webview_window(LABEL) {
        Some(window) => {
            window.show()?;
            window.set_focus()
        }
        None => Ok(()),
    }
}

/// If the page never reports in (stuck load, crashed script), reload it once, then show the
/// window anyway so a problem is visible instead of an invisible window.
fn watch_render(window: WebviewWindow) {
    std::thread::spawn(move || {
        std::thread::sleep(RENDER_WAIT);
        if window.is_visible().unwrap_or(true) {
            return;
        }
        eprintln!("settings page did not render in time, reloading");
        let _ = window.eval("location.reload()");
        std::thread::sleep(RENDER_WAIT);
        if !window.is_visible().unwrap_or(true) {
            eprintln!("settings page still not rendered, showing the window anyway");
            let _ = window.show();
        }
    });
}
