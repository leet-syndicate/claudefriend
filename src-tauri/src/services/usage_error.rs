use serde::Serialize;

/// Serialized to the frontend as `{ "kind": "...", ... }`. Never contains the token.
#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum UsageError {
    /// No Claude Code login found on this machine.
    NotSignedIn,
    /// Token expired or rejected; Claude Code refreshes it when it next runs.
    TokenExpired,
    Network {
        message: String,
    },
    Unexpected {
        message: String,
    },
}
