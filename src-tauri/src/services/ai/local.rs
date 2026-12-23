use std::path::{Path, PathBuf};

use tauri::AppHandle;

use super::catalog::Model;
use super::server::Server;
use super::target::{Api, Target};
use super::{store, AiService};

impl AiService {
    /// The running server for a model, (re)starting it if needed.
    pub(super) fn local(
        &self,
        app: &AppHandle,
        model: &Model,
        cpu: bool,
    ) -> Result<Target, String> {
        let path = store::model_path(app, model)?;
        let mut servers = self.servers.lock().unwrap_or_else(|e| e.into_inner());
        let index = match servers.iter_mut().position(|s| s.serves(&path, cpu)) {
            Some(index) => index,
            None => {
                servers.retain(|s| !s.has(&path));
                servers.push(Server::start(&store::server_exe(app)?, &path, cpu)?);
                servers.len() - 1
            }
        };
        let server = &servers[index];
        Ok(Target {
            api: Api::Local,
            url: server.url.clone(),
            key: server.key.clone(),
            model: model.id.to_string(),
            max_tokens: 1024,
            effort: "low",
        })
    }

    /// Unloads every model that isn't in `keep`.
    pub(super) fn keep_only(&self, keep: &[PathBuf]) {
        let mut servers = self.servers.lock().unwrap_or_else(|e| e.into_inner());
        servers.retain(|s| keep.iter().any(|path: &PathBuf| s.has(Path::new(path))));
    }

    pub fn stop(&self) {
        self.keep_only(&[]);
    }
}
