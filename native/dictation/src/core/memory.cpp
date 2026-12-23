#include "core/system.hpp"

#include <windows.h>

namespace sys {

unsigned long long free_memory_mb() {
    MEMORYSTATUSEX status{};
    status.dwLength = sizeof(status);
    return GlobalMemoryStatusEx(&status) ? status.ullAvailPhys / (1024 * 1024) : 0;
}

unsigned long long total_memory_mb() {
    MEMORYSTATUSEX status{};
    status.dwLength = sizeof(status);
    return GlobalMemoryStatusEx(&status) ? status.ullTotalPhys / (1024 * 1024) : 0;
}

}  // namespace sys
