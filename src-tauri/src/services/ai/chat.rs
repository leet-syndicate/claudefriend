use std::time::{Duration, Instant};

use serde_json::Value;

use super::request;
use super::target::{Api, Reply, Target};

/// One request. A local model may still be loading (503), or its server still starting (nothing
/// listening yet, which only takes seconds; longer means it died).
pub fn complete(t: &Target, system: &str, user: &str) -> Result<Reply, String> {
    let mut builder = reqwest::blocking::Client::builder().timeout(Duration::from_secs(120));
    if t.api == Api::Local {
        builder = builder.no_proxy();
    }
    let client = builder.build().map_err(|e| e.to_string())?;
    let body = request::body(t, system, user);
    let started = Instant::now();
    loop {
        let mut call = client.post(request::endpoint(t)).json(&body);
        call = match t.api {
            Api::Anthropic => call
                .header("x-api-key", &t.key)
                .header("anthropic-version", "2023-06-01"),
            _ if t.key.is_empty() => call,
            _ => call.bearer_auth(&t.key),
        };
        let asked = Instant::now();
        let sent = call.send();
        let patience = match &sent {
            Ok(response) if response.status() == 503 => 90,
            Err(e) if e.is_connect() => 15,
            _ => 0,
        };
        if t.api == Api::Local && started.elapsed() < Duration::from_secs(patience) {
            std::thread::sleep(Duration::from_millis(300));
            continue;
        }
        let value: Value = sent
            .and_then(|r| r.error_for_status())
            .and_then(|r| r.json())
            .map_err(|e| e.to_string())?;
        let (text, tokens_in, tokens_out) = request::parse(t.api, &value)?;
        return Ok(Reply {
            text,
            tokens_in,
            tokens_out,
            ms: asked.elapsed().as_millis() as u64,
            tokens_per_second: value["timings"]["predicted_per_second"].as_f64(),
        });
    }
}
