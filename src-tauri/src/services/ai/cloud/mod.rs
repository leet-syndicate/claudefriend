//! The optional cloud. Nothing is sent unless it is switched on, the user agreed to this exact
//! address and (except for a server on this PC) a key is stored.

pub mod key;
pub mod models;
pub mod usage;

use crate::services::settings::CloudSettings;

/// Where requests go, or `None` if the address isn't acceptable (unencrypted, or empty).
pub fn base_url(c: &CloudSettings) -> Option<String> {
    let url = match c.provider.as_str() {
        "anthropic" => "https://api.anthropic.com/v1",
        "openai" => "https://api.openai.com/v1",
        "openrouter" => "https://openrouter.ai/api/v1",
        "groq" => "https://api.groq.com/openai/v1",
        "custom" => c.url.trim().trim_end_matches('/'),
        _ => return None,
    };
    let safe = url.starts_with("https://") || is_local(url);
    safe.then(|| url.to_string())
}

pub fn is_local(url: &str) -> bool {
    ["http://127.0.0.1", "http://localhost"].iter().any(|p| {
        url.strip_prefix(p)
            .is_some_and(|rest| rest.is_empty() || rest.starts_with([':', '/']))
    })
}

/// The address to send to, if the user has allowed it.
pub fn allowed_url(c: &CloudSettings) -> Option<String> {
    base_url(c).filter(|url| c.enabled && !c.model.is_empty() && c.consent_url == *url)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn needs_the_switch_and_consent_for_this_address() {
        let mut c = CloudSettings::default();
        assert!(allowed_url(&c).is_none());
        c.enabled = true;
        assert!(allowed_url(&c).is_none());
        c.consent_url = "https://api.anthropic.com/v1".into();
        assert!(allowed_url(&c).is_some());
        c.provider = "openai".into();
        assert!(allowed_url(&c).is_none());
        c.provider = "custom".into();
        c.url = "http://example.com/v1".into();
        assert!(base_url(&c).is_none());
        assert!(!is_local("http://localhost.example.com"));
        assert!(is_local("http://127.0.0.1:1234/v1"));
    }
}
