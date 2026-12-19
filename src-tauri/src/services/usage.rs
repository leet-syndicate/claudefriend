use serde::{Deserialize, Serialize};

use super::usage_error::UsageError;

// UNDOCUMENTED endpoint (the one Claude Code itself uses for /usage). It may change
// or disappear; everything that depends on it lives in this file.
const USAGE_URL: &str = "https://api.anthropic.com/api/oauth/usage";

#[derive(Deserialize)]
struct RawWindow {
    utilization: Option<f64>,
    resets_at: Option<String>,
}

#[derive(Deserialize)]
struct RawUsage {
    five_hour: Option<RawWindow>,
    seven_day: Option<RawWindow>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsageWindow {
    /// Percent used, 0-100.
    pub utilization: f64,
    pub resets_at: Option<String>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsageSnapshot {
    pub five_hour: Option<UsageWindow>,
    pub seven_day: Option<UsageWindow>,
}

fn window(raw: Option<RawWindow>) -> Option<UsageWindow> {
    let raw = raw?;
    Some(UsageWindow {
        utilization: raw.utilization?.clamp(0.0, 100.0),
        resets_at: raw.resets_at,
    })
}

pub async fn fetch(token: &str) -> Result<UsageSnapshot, UsageError> {
    let response = reqwest::Client::new()
        .get(USAGE_URL)
        .bearer_auth(token)
        .header("anthropic-beta", "oauth-2025-04-20")
        .header("User-Agent", "ClaudeFriend")
        .send()
        .await
        .map_err(|e| UsageError::Network {
            message: e.without_url().to_string(),
        })?;

    let status = response.status();
    if status == 401 || status == 403 {
        return Err(UsageError::TokenExpired);
    }
    if !status.is_success() {
        return Err(UsageError::Unexpected {
            message: format!("HTTP {status}"),
        });
    }

    let raw: RawUsage = response.json().await.map_err(|e| UsageError::Unexpected {
        message: format!("bad response: {}", e.without_url()),
    })?;
    Ok(UsageSnapshot {
        five_hour: window(raw.five_hour),
        seven_day: window(raw.seven_day),
    })
}
