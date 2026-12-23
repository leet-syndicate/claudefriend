//! The model downloads in progress, each with its own cancel switch.

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};

#[derive(Default)]
pub struct Downloads(Mutex<HashMap<&'static str, Arc<AtomicBool>>>);

impl Downloads {
    fn map(&self) -> MutexGuard<'_, HashMap<&'static str, Arc<AtomicBool>>> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// The new download's cancel switch; `None` if this model is already downloading.
    pub fn start(&self, id: &'static str) -> Option<Arc<AtomicBool>> {
        let mut map = self.map();
        (!map.contains_key(id)).then(|| map.entry(id).or_default().clone())
    }

    pub fn cancel(&self, id: &str) {
        if let Some(cancel) = self.map().get(id) {
            cancel.store(true, Ordering::SeqCst);
        }
    }

    pub fn finish(&self, id: &str) {
        self.map().remove(id);
    }

    pub fn any(&self) -> bool {
        !self.map().is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runs_side_by_side_and_cancels_one() {
        let downloads = Downloads::default();
        let (a, b) = (downloads.start("a").unwrap(), downloads.start("b").unwrap());
        assert!(downloads.start("a").is_none());
        downloads.cancel("a");
        assert!(a.load(Ordering::SeqCst) && !b.load(Ordering::SeqCst));
        downloads.finish("a");
        assert!(downloads.any() && downloads.start("a").is_some());
    }
}
