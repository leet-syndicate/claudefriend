//! Current weather from Open-Meteo (free, no key). Nothing is sent unless the user agreed in
//! Settings; then only the coordinates picked on the map.

use std::sync::Mutex;
use std::time::{Duration, Instant};

use reqwest::blocking::Client;
use serde_json::Value;
use tauri::AppHandle;

use crate::services::settings;

const FRESH: Duration = Duration::from_secs(15 * 60);
/// (place, weather code, when it was asked)
static CACHE: Mutex<Option<((f64, f64), u64, Instant)>> = Mutex::new(None);

/// The WMO weather code for the chosen place; `None` while weather is off. Blocking.
pub fn current(app: &AppHandle) -> Result<Option<u64>, String> {
    let island = settings::load(&settings::path(app)?).island;
    let (true, Some(lat), Some(lon)) = (island.weather, island.weather_lat, island.weather_lon)
    else {
        return Ok(None);
    };
    let place = (lat, lon);
    let mut cache = CACHE.lock().unwrap_or_else(|e| e.into_inner());
    if let Some((cached, code, at)) = cache.as_ref() {
        if *cached == place && at.elapsed() < FRESH {
            return Ok(Some(*code));
        }
    }
    let code = fetch(lat, lon)?;
    *cache = Some((place, code, Instant::now()));
    Ok(Some(code))
}

fn fetch(lat: f64, lon: f64) -> Result<u64, String> {
    let client = Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(|e| e.to_string())?;
    let forecast: Value = client
        .get("https://api.open-meteo.com/v1/forecast")
        .query(&[
            ("latitude", lat.to_string()),
            ("longitude", lon.to_string()),
            ("current", "weather_code".into()),
        ])
        .send()
        .and_then(|r| r.error_for_status())
        .and_then(|r| r.json())
        .map_err(|e| format!("Couldn't get the weather: {e}"))?;
    let code = forecast["current"]["weather_code"].as_u64();
    code.ok_or("The weather reply had no conditions".into())
}
