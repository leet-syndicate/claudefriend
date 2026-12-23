#pragma once

// Hardware and load awareness, so transcription is as fast as the machine allows
// without making anything else on the PC slower.
namespace sys {

int physical_cores();                   // real cores, not hyper-threads
double cpu_load();                      // 0..1 system-wide, recent
unsigned long long free_memory_mb();
unsigned long long total_memory_mb();

struct Budget {
    int threads;      // more on strong hardware, fewer while the PC is busy
    bool background;  // run at idle priority so other apps keep priority
};
Budget plan_transcription();

// Lowers this process' priority while alive (when `background`), then restores it.
class PriorityScope {
public:
    explicit PriorityScope(bool background);
    ~PriorityScope();
    PriorityScope(const PriorityScope&) = delete;
    PriorityScope& operator=(const PriorityScope&) = delete;

private:
    bool active_;
};

}  // namespace sys