#include "core/system.hpp"

#include <windows.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <thread>
#include <vector>

namespace sys {
namespace {

constexpr int kMaxThreads = 8;      // whisper gains little beyond this
constexpr double kBusyLoad = 0.6;   // above this, yield to everything else

struct Times {
    ULONGLONG idle, total, self;  // self: CPU time used by this process
};

ULONGLONG to_u64(FILETIME f) { return (ULONGLONG(f.dwHighDateTime) << 32) | f.dwLowDateTime; }

Times snapshot() {
    FILETIME idle, kernel, user, created, exited, self_kernel, self_user;
    GetSystemTimes(&idle, &kernel, &user);
    GetProcessTimes(GetCurrentProcess(), &created, &exited, &self_kernel, &self_user);
    // System kernel time includes idle time.
    return {to_u64(idle), to_u64(kernel) + to_u64(user), to_u64(self_kernel) + to_u64(self_user)};
}

}  // namespace

int physical_cores() {
    static const int cores = [] {
        DWORD length = 0;
        GetLogicalProcessorInformationEx(RelationProcessorCore, nullptr, &length);
        std::vector<char> buffer(length);
        int count = 0;
        if (length &&
            GetLogicalProcessorInformationEx(
                RelationProcessorCore, reinterpret_cast<PSYSTEM_LOGICAL_PROCESSOR_INFORMATION_EX>(buffer.data()),
                &length)) {
            for (DWORD at = 0; at < length;) {
                at += reinterpret_cast<PSYSTEM_LOGICAL_PROCESSOR_INFORMATION_EX>(buffer.data() + at)->Size;
                ++count;
            }
        }
        // Fallback assumes hyper-threading.
        return count > 0 ? count : std::max(1, (int)std::thread::hardware_concurrency() / 2);
    }();
    return cores;
}

double cpu_load() {
    using clock = std::chrono::steady_clock;
    static Times previous{};
    static clock::time_point at{};
    static double load = 0;

    auto now = clock::now();
    if (at != clock::time_point{} && now - at < std::chrono::milliseconds(300)) return load;

    if (at == clock::time_point{} || now - at > std::chrono::seconds(2)) {
        previous = snapshot();  // stale baseline: measure over a short fresh window instead
        Sleep(120);
    }
    Times current = snapshot();
    ULONGLONG total = current.total - previous.total, idle = current.idle - previous.idle;
    ULONGLONG self = current.self - previous.self;
    // Load caused by everything except us (our own warm-up must not make us think the PC is busy).
    ULONGLONG others = total > idle + self ? total - idle - self : 0;
    load = total ? std::clamp(double(others) / double(total), 0.0, 1.0) : 0.0;
    previous = current;
    at = clock::now();
    return load;
}

unsigned long long free_memory_mb() {
    MEMORYSTATUSEX status{};
    status.dwLength = sizeof(status);
    return GlobalMemoryStatusEx(&status) ? status.ullAvailPhys / (1024 * 1024) : 0;
}

Budget plan_transcription() {
    double load = cpu_load();
    int most = std::clamp(physical_cores(), 1, kMaxThreads);
    int threads = std::clamp((int)std::lround(most * (1.0 - load)), 1, most);
    return {threads, load >= kBusyLoad};
}

PriorityScope::PriorityScope(bool background) : active_(background) {
    if (active_) SetPriorityClass(GetCurrentProcess(), IDLE_PRIORITY_CLASS);
}

PriorityScope::~PriorityScope() {
    if (active_) SetPriorityClass(GetCurrentProcess(), NORMAL_PRIORITY_CLASS);
}

}  // namespace sys