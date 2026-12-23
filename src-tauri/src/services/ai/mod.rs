//! AI text editing and compression. Runs on this computer with a downloaded model (llama.cpp on
//! 127.0.0.1); only if the user turns the cloud on and agrees does text go anywhere else.

mod accept;
pub mod bench;
mod catalog;
mod catalog_speech;
mod catalog_text;
mod chat;
mod chunk;
pub mod cloud;
mod download;
#[cfg(test)]
mod download_test;
mod downloads;
mod job;
#[cfg(test)]
mod live_test;
mod local;
mod pipeline;
mod prompt;
mod recommend;
mod record;
mod request;
#[cfg(test)]
mod request_test;
mod rewrite;
mod route;
mod server;
pub mod stats;
mod store;
mod target;
mod unzip;
mod warm;

pub use catalog::{find, models, Kind, Model};
pub use recommend::recommend;
pub use rewrite::Rewrite;
pub use route::available;
pub use store::{active_model, data_dir, install, installed, model_path, uninstall};

use std::sync::Mutex;

#[derive(Default)]
pub struct AiService {
    /// The loaded local models: one for editing, and one for compression if it differs.
    servers: Mutex<Vec<server::Server>>,
    pub downloads: downloads::Downloads,
}
