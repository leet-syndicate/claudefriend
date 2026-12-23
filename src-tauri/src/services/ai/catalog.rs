/// A file to download, pinned to an exact version and checked against its SHA-256.
pub struct Asset {
    pub file: &'static str,
    pub url: &'static str,
    pub size: u64,
    pub sha256: &'static str,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    /// Edits and compresses text (llama.cpp).
    Text,
    /// Turns speech into text (whisper.cpp, built into the engine).
    Speech,
}

pub struct Model {
    pub id: &'static str,
    pub kind: Kind,
    pub name: &'static str,
    pub note: &'static str,
    pub asset: Asset,
}

/// llama.cpp (MIT), which runs the text models. Downloaded with the first one.
pub const RUNTIME_BUILD: &str = "b13649";
pub const RUNTIME: Asset = Asset {
    file: "llama.zip",
    url: "https://github.com/ggml-org/llama.cpp/releases/download/b13649/llama-b13649-bin-win-vulkan-x64.zip",
    size: 31_158_618,
    sha256: "f9df44cb91b6fb903ef6741c69f376ae4b383eca11d2515a6f1bc06a4a5a0a79",
};

pub fn models() -> impl Iterator<Item = &'static Model> {
    super::catalog_speech::SPEECH
        .iter()
        .chain(super::catalog_text::TEXT)
}

pub fn find(id: &str) -> Option<&'static Model> {
    models().find(|m| m.id == id)
}
