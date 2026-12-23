//! Downloads the real runtime (31 MB): `cargo test download -- --ignored`

use std::sync::atomic::AtomicBool;

use super::catalog::RUNTIME;
use super::download::{fetch, CANCELLED};

#[test]
#[ignore]
fn download_verifies_and_cancels() {
    let target = std::env::temp_dir().join("claudefriend-download-test.zip");
    let _ = std::fs::remove_file(&target);
    let stopped = fetch(&RUNTIME, &target, &AtomicBool::new(true), &mut |_| {});
    assert_eq!(stopped.unwrap_err(), CANCELLED);
    assert!(!target.exists() && !target.with_extension("part").exists());

    let mut last = 0;
    fetch(&RUNTIME, &target, &AtomicBool::new(false), &mut |n| {
        last = n
    })
    .unwrap();
    assert_eq!(last, RUNTIME.size);
    std::fs::remove_file(target).unwrap();
}
