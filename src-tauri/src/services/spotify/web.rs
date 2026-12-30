//! Finds a song or playlist and starts it on this computer's Spotify.

use std::time::Duration;

use reqwest::blocking::{Client, RequestBuilder};
use serde_json::{json, Value};

const API: &str = "https://api.spotify.com/v1";

pub(super) fn play(token: &str, kind: &str, query: &str) -> Result<(), String> {
    let client = Client::new();
    let get = |path: &str, params: &[(&str, &str)]| {
        send(
            client
                .get(format!("{API}{path}"))
                .bearer_auth(token)
                .query(params),
        )
    };
    let search = |kind: &str| -> Result<String, String> {
        let found = get("/search", &[("q", query), ("type", kind), ("limit", "5")])?;
        first_uri(&found[format!("{kind}s")]["items"])
            .ok_or(format!("Spotify found nothing for {query}"))
    };
    let body = if kind == "song" {
        json!({ "uris": [search("track")?] })
    } else {
        // The user's own playlists win over public ones.
        let mine = get("/me/playlists", &[("limit", "50")])?;
        let uri = match named(&mine["items"], query) {
            Some(uri) => uri,
            None => search("playlist")?,
        };
        json!({ "context_uri": uri })
    };
    let mut device = pick_device(&get("/me/player/devices", &[])?);
    if device.is_none() {
        super::open("spotify:")?;
        for _ in 0..10 {
            std::thread::sleep(Duration::from_secs(1));
            device = pick_device(&get("/me/player/devices", &[])?);
            if device.is_some() {
                break;
            }
        }
    }
    let device = device.ok_or("Open Spotify and try again")?;
    let request = client
        .put(format!("{API}/me/player/play"))
        .bearer_auth(token);
    send(request.query(&[("device_id", device.as_str())]).json(&body)).map(|_| ())
}

fn send(request: RequestBuilder) -> Result<Value, String> {
    let response = request.send().map_err(|e| e.to_string())?;
    match response.status().as_u16() {
        403 => Err("Spotify refused: playing by name needs Premium".into()),
        s if s >= 400 => Err(format!("Spotify error {s}")),
        // Playback calls answer with an empty body.
        _ => Ok(response.json().unwrap_or(Value::Null)),
    }
}

fn first_uri(items: &Value) -> Option<String> {
    // Search results can contain nulls.
    let uri = items.as_array()?.iter().find_map(|i| i["uri"].as_str());
    uri.map(String::from)
}

/// A playlist by name; case, spaces and symbols don't count. Exact beats partial.
fn named(items: &Value, query: &str) -> Option<String> {
    let key = |s: &str| -> String {
        let letters = s.chars().filter(|c| c.is_alphanumeric());
        letters.flat_map(char::to_lowercase).collect()
    };
    let wanted = key(query);
    let lists = items.as_array()?;
    let name = |list: &Value| key(list["name"].as_str().unwrap_or(""));
    let found = lists.iter().find(|l| name(l) == wanted).or_else(|| {
        lists
            .iter()
            .find(|l| !wanted.is_empty() && name(l).contains(&wanted))
    });
    found?["uri"].as_str().map(String::from)
}

fn pick_device(reply: &Value) -> Option<String> {
    let devices = reply["devices"].as_array()?;
    let computer = devices.iter().find(|d| d["type"] == "Computer");
    let active = devices.iter().find(|d| d["is_active"] == true);
    active.or(computer)?["id"].as_str().map(String::from)
}

#[cfg(test)]
#[path = "web_test.rs"]
mod tests;
