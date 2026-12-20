//! Diagnostics for `pnpm tauri dev` (any debug build, or release with CLAUDEFRIEND_DEBUG=1):
//! one timestamped stream in the terminal for the app, the engine and the UI, plus a watchdog
//! that says when the UI or the main thread stops responding.

use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::sync::OnceLock;
use std::time::{Duration, Instant};

use tauri::AppHandle;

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
        eprintln!("[{:8.2}s] [{tag}] {}", now_ms() as f64 / 1000.0, message.as_ref());
    }
}

pub fn count_event() {
    EVENTS.fetch_add(1, Relaxed);
}

pub fn ui_beat() {
    UI_BEAT.store(now_ms().max(1), Relaxed);
}

pub fn spawn_watchdog(app: AppHandle) {
    if !enabled() {
        return;
    }
    MAIN_BEAT.store(now_ms(), Relaxed);
    log("watchdog", "started: reports UI / main-thread stalls, event floods and a 10 s summary");
    std::thread::spawn(move || {
        let (mut main_hung, mut ui_hung, mut ticks, mut total_events) = (false, false, 0u32, 0u64);
        loop {
            std::thread::sleep(Duration::from_secs(1));
            ticks += 1;
            let _ = app.run_on_main_thread(|| MAIN_BEAT.store(now_ms(), Relaxed));
            let now = now_ms();
            let main_age = now.saturating_sub(MAIN_BEAT.load(Relaxed));
            let ui = UI_BEAT.load(Relaxed);
            let ui_age = if ui == 0 { 0 } else { now.saturating_sub(ui) };
            let events = EVENTS.swap(0, Relaxed);
            total_events += events;

            if main_age > 2500 {
                log("watchdog", format!("MAIN THREAD blocked for {:.1}s (window events and sync commands are stuck)", main_age as f64 / 1000.0));
                main_hung = true;
            } else if main_hung {
                log("watchdog", "main thread recovered");
                main_hung = false;
            }
            if ui_age > 3000 {
                log("watchdog", format!("UI not responding: no heartbeat from the island for {:.1}s", ui_age as f64 / 1000.0));
                ui_hung = true;
            } else if ui_hung {
                log("watchdog", "UI recovered");
                ui_hung = false;
            }
            if events > 30 {
                log("watchdog", format!("event flood: {events} engine/UI events in the last second"));
            }
            if ticks % 10 == 0 {
                log("watchdog", format!("alive: ui heartbeat age {:.1}s, main thread age {:.1}s, {total_events} events in 10s", ui_age as f64 / 1000.0, main_age as f64 / 1000.0));
                total_events = 0;
            }
        }
    });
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
