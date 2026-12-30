mod commands;
mod services;
mod windows;

use services::ai::AiService;
use services::dictation::DictationService;
use services::settings;
use services::updater::UpdateState;
use services::usage::UsageCache;
use tauri::Manager;
use windows::hit_area::{spawn_click_through, HitArea};

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(HitArea::default())
        .manage(UsageCache::default())
        .manage(DictationService::default())
        .manage(AiService::default())
        .manage(UpdateState::default())
        .invoke_handler(tauri::generate_handler![
            commands::island::set_island_hit_area,
            commands::island::get_island_edge,
            commands::island::drag_island,
            commands::ai_list::list_ai_models,
            commands::ai::download_ai_model,
            commands::ai::cancel_ai_download,
            commands::ai::remove_ai_model,
            commands::ai::benchmark_ai_model,
            commands::cloud::cloud_status,
            commands::spotify::spotify_connected,
            commands::spotify::spotify_connect,
            commands::cloud::set_cloud_key,
            commands::cloud::list_cloud_models,
            commands::activity::get_activity,
            services::devlog::dev_log,
            services::devlog::ui_heartbeat,
            commands::usage::get_claude_usage,
            commands::settings::get_settings,
            commands::settings::set_settings,
            commands::settings::open_settings_window,
            commands::settings::settings_ready,
            commands::settings::open_github_url,
            commands::microphones::list_microphones,
            commands::media::is_media_playing,
            commands::weather::get_weather,
            commands::capabilities::get_dictation_capabilities,
            commands::updates::get_update_status,
            commands::updates::check_for_update,
            commands::updates::install_update
        ])
        .setup(|app| {
            let island = app
                .get_webview_window("island")
                .ok_or("island window missing from config")?;
            let placement = windows::placement::load(app.handle());
            windows::island::place(&island, &placement)?;
            app.state::<HitArea>().set_edge(placement.edge);
            spawn_click_through(island.clone(), app.state::<HitArea>().inner().clone());
            island.show()?;
            services::devlog::spawn_watchdog(app.handle().clone());
            // Off the main thread: starting the engine can wait on a model download.
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                restore_dictation(&handle);
                DictationService::supervise(handle);
            });
            services::updater::spawn_background_check(app.handle().clone());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running ClaudeFriend");
}

/// Re-enables the hotkey at launch if the user left dictation on.
fn restore_dictation(app: &tauri::AppHandle) {
    let Ok(path) = settings::path(app) else {
        return;
    };
    let dictation = settings::load(&path).dictation;
    let started = std::time::Instant::now();
    let result = app.state::<DictationService>().restore(app, &dictation);
    services::devlog::log(
        "startup",
        format!(
            "restore dictation (enabled={}): {:?} in {} ms (background thread)",
            dictation.enabled,
            result,
            started.elapsed().as_millis()
        ),
    );
    if let Err(message) = result {
        eprintln!("dictation hotkey unavailable: {message}");
    }
}
