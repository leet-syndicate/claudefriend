use tauri::{AppHandle, Manager, State};

use crate::services::usage::{fetch, read_access_token, UsageCache, UsageError, UsageSnapshot};

#[tauri::command]
pub async fn get_claude_usage(
    app: AppHandle,
    cache: State<'_, UsageCache>,
) -> Result<UsageSnapshot, UsageError> {
    if let Some(snapshot) = cache.fresh() {
        return Ok(snapshot);
    }
    let home = app.path().home_dir().map_err(|e| UsageError::Unexpected {
        message: e.to_string(),
    })?;
    let token = read_access_token(&home)?;
    let snapshot = fetch(&token).await?;
    cache.store(snapshot.clone());
    Ok(snapshot)
}
