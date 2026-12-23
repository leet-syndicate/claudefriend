//! Diagnostics for `pnpm tauri dev` (any debug build, or release with CLAUDEFRIEND_DEBUG=1):
//! one timestamped stream in the terminal for the app, the engine and the UI, plus a watchdog
//! that says when the UI or the main thread stops responding.

mod watchdog;

use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::sync::OnceLock;
use std::time::Instant;

pub use watchdog::spawn_watchdog;

static START: OnceLock<Instant> = OnceLock::new();
static EVENTS: AtomicU64 = AtomicU64::new(0); // engine lines + UI events since the last second
static UI_BEAT: AtomicU64 = AtomicU64::new(0); // ms since start of the island's last heartbeat; 0 = none yet
static MAIN_BEAT: AtomicU64 = AtomicU64::new(0);

fn now_ms() -> u64 {
    START.get_or_init(Instant::now).elapsed().as_millis() as u64
}

pub fn enabled() -> bool {
    cfg!(debug_assertions) || std::env::var_os("CLAUDEFRIEND_DEBUG").is_some()
}

pub fn log(tag: &str, message: impl AsRef<str>) {
    if enabled() {
        eprintln!(
            "[{:8.2}s] [{tag}] {}",
            now_ms() as f64 / 1000.0,
            message.as_ref()
        );
    }
}

pub fn count_event() {
    EVENTS.fetch_add(1, Relaxed);
}

pub fn ui_beat() {
    UI_BEAT.store(now_ms().max(1), Relaxed);
}

/// The page's console, errors and long tasks, so they show up in the terminal.
#[tauri::command]
pub async fn dev_log(level: String, message: String) {
    log(&format!("ui:{level}"), message);
}

/// Sent by the island page every second; the watchdog reports when it stops.
#[tauri::command]
pub async fn ui_heartbeat() {
    ui_beat();
}
