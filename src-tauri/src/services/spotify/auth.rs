//! Spotify login (OAuth with PKCE, no client secret). Only the refresh token is kept, in
//! Windows Credential Manager.

mod callback;
mod pkce;

use std::hash::{BuildHasher, RandomState};

use reqwest::blocking::Client;
use reqwest::Url;
use serde_json::Value;

use crate::services::ai::cloud::key;

const STORE: &str = "spotify";
const REDIRECT: &str = "http://127.0.0.1:8888/callback";
const SCOPES: &str = "user-read-playback-state user-modify-playback-state playlist-read-private";

pub fn connected() -> bool {
    key::read(STORE).is_some()
}

/// Opens Spotify's consent page and waits for the answer. Blocking.
pub fn connect(client_id: &str) -> Result<(), String> {
    if client_id.is_empty() || !client_id.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err("Enter your Spotify Client ID first".into());
    }
    // RandomState is seeded by the OS.
    let random = || format!("{:016x}", RandomState::new().hash_one(0));
    let verifier: String = (0..4).map(|_| random()).collect();
    let state = random();
    let challenge = pkce::challenge(&verifier);
    let url = Url::parse_with_params(
        "https://accounts.spotify.com/authorize",
        [
            ("client_id", client_id),
            ("response_type", "code"),
            ("redirect_uri", REDIRECT),
            ("scope", SCOPES),
            ("state", &state),
            ("code_challenge_method", "S256"),
            ("code_challenge", &challenge),
        ],
    )
    .map_err(|e| e.to_string())?;
    let code = callback::wait(&state, || super::open(url.as_str()))?;
    request(&[
        ("grant_type", "authorization_code"),
        ("client_id", client_id),
        ("code", &code),
        ("redirect_uri", REDIRECT),
        ("code_verifier", &verifier),
    ])
    .map(|_| ())
}

/// A fresh access token.
pub(super) fn token(client_id: &str) -> Result<String, String> {
    let refresh = key::read(STORE).ok_or("Connect Spotify in Settings first")?;
    request(&[
        ("grant_type", "refresh_token"),
        ("client_id", client_id),
        ("refresh_token", &refresh),
    ])
}

fn request(form: &[(&str, &str)]) -> Result<String, String> {
    let reply: Value = Client::new()
        .post("https://accounts.spotify.com/api/token")
        .form(form)
        .send()
        .and_then(|r| r.error_for_status())
        .and_then(|r| r.json())
        .map_err(|e| format!("Spotify login failed, connect again: {e}"))?;
    if let Some(refresh) = reply["refresh_token"].as_str() {
        key::write(STORE, refresh)?;
    }
    let access = reply["access_token"].as_str();
    access
        .map(String::from)
        .ok_or("Spotify sent no token".into())
}
