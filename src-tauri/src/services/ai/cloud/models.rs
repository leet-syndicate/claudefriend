use std::time::Duration;

use serde_json::Value;

/// The model ids the provider offers for this key. Also serves as the connection test.
pub fn list(url: &str, key: &str) -> Result<Vec<String>, String> {
    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| e.to_string())?;
    let mut request = client.get(format!("{url}/models"));
    if url.contains("api.anthropic.com") {
        request = request
            .header("x-api-key", key)
            .header("anthropic-version", "2023-06-01");
    } else if !key.is_empty() {
        request = request.bearer_auth(key);
    }
    let reply: Value = request
        .send()
        .and_then(|r| r.error_for_status())
        .and_then(|r| r.json())
        .map_err(|e| format!("Couldn't reach the provider: {e}"))?;
    let ids = reply["data"].as_array().ok_or("No model list came back")?;
    Ok(ids
        .iter()
        .filter_map(|m| m["id"].as_str().map(str::to_string))
        .collect())
}
