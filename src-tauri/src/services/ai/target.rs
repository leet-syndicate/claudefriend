/// Which kind of API a target speaks.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Api {
    /// The llama.cpp server on this computer.
    Local,
    /// An OpenAI-style chat endpoint.
    OpenAi,
    /// Claude's Messages API.
    Anthropic,
}

/// One place a text can be sent to.
pub struct Target {
    pub api: Api,
    /// Base address without the final path.
    pub url: String,
    pub key: String,
    pub model: String,
    /// Longest reply allowed.
    pub max_tokens: u64,
    /// Claude: how much it may think ("low" or "medium").
    pub effort: &'static str,
}

pub struct Reply {
    pub text: String,
    pub tokens_in: u64,
    pub tokens_out: u64,
    pub ms: u64,
    /// Generation speed, as reported by the local server.
    pub tokens_per_second: Option<f64>,
}
