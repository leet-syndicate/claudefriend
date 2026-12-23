use std::process::Child;

/// A job object that Windows closes with the app, so a crash can't leave a model in memory.
#[cfg(windows)]
pub fn tie_to_app(child: &Child) {
    use std::os::windows::io::AsRawHandle;
    use std::sync::OnceLock;
    use windows::Win32::Foundation::HANDLE;
    use windows::Win32::System::JobObjects::*;

    static JOB: OnceLock<usize> = OnceLock::new();
    let job = *JOB.get_or_init(|| unsafe {
        let Ok(job) = CreateJobObjectW(None, None) else {
            return 0;
        };
        let mut limits = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
        limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        let size = std::mem::size_of_val(&limits) as u32;
        let info = std::ptr::from_ref(&limits).cast();
        let _ = SetInformationJobObject(job, JobObjectExtendedLimitInformation, info, size);
        job.0 as usize
    });
    unsafe {
        let _ = AssignProcessToJobObject(HANDLE(job as *mut _), HANDLE(child.as_raw_handle()));
    }
}

#[cfg(not(windows))]
pub fn tie_to_app(_: &Child) {}
