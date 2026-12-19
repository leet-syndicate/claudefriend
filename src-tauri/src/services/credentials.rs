use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::Deserialize;

use super::usage_error::UsageError;

#[derive(Deserialize)]
struct CredentialsFile {
    #[serde(rename = "claudeAiOauth")]
    oauth: Option<OAuth>,
}

#[derive(Deserialize)]
struct OAuth {
    #[serde(rename = "accessToken")]
    access_token: String,
    #[serde(rename = "expiresAt")]
    expires_at: Option<u64>,
}

/// Reads the access token Claude Code stored when the user signed in.
/// Read-only: we never write, refresh or persist the token anywhere.
pub fn read_access_token(home: &Path) -> Result<String, UsageError> {
    let path = home.join(".claude").join(".credentials.json");
    let text = fs::read_to_string(&path).map_err(|_| UsageError::NotSignedIn)?;
    let file: CredentialsFile = serde_json::from_str(&text).map_err(|_| UsageError::NotSignedIn)?;
    let oauth = file.oauth.ok_or(UsageError::NotSignedIn)?;

    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    match oauth.expires_at {
        Some(expiry) if expiry <= now_ms => Err(UsageError::TokenExpired),
        _ => Ok(oauth.access_token),
    }
}
