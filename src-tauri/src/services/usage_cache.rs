use std::sync::Mutex;
use std::time::{Duration, Instant};

use super::usage::UsageSnapshot;

const TTL: Duration = Duration::from_secs(60);

/// Keeps the usage endpoint from being hit more than once a minute.
#[derive(Default)]
pub struct UsageCache(Mutex<Option<(Instant, UsageSnapshot)>>);

impl UsageCache {
    pub fn fresh(&self) -> Option<UsageSnapshot> {
        let guard = self.0.lock().unwrap_or_else(|e| e.into_inner());
        guard
            .as_ref()
            .filter(|(at, _)| at.elapsed() < TTL)
            .map(|(_, s)| s.clone())
    }

    pub fn store(&self, snapshot: UsageSnapshot) {
        *self.0.lock().unwrap_or_else(|e| e.into_inner()) = Some((Instant::now(), snapshot));
    }
}
