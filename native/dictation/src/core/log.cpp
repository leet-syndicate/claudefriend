#include "core/log.hpp"

#include <windows.h>

#include <filesystem>
#include <fstream>
#include <mutex>

namespace {

constexpr auto kMaxBytes = 256 * 1024;

std::filesystem::path log_path() {
    wchar_t base[MAX_PATH]{};
    if (!GetEnvironmentVariableW(L"LOCALAPPDATA", base, MAX_PATH)) return {};
    return std::filesystem::path(base) / L"dev.claudefriend.app" / L"engine.log";
}

}  // namespace

void log_line(const std::string& line) {
    static std::mutex lock;
    static const std::filesystem::path path = log_path();
    static bool trimmed = false;
    if (path.empty()) return;

    std::lock_guard guard(lock);
    std::error_code ignored;
    if (!trimmed) {  // start fresh once the file has grown, instead of growing forever
        trimmed = true;
        if (std::filesystem::file_size(path, ignored) > kMaxBytes) std::filesystem::remove(path, ignored);
    }
    SYSTEMTIME now;
    GetLocalTime(&now);
    char stamp[32];
    snprintf(stamp, sizeof stamp, "%02d:%02d:%02d.%03d ", now.wHour, now.wMinute, now.wSecond, now.wMilliseconds);
    std::ofstream(path, std::ios::app) << stamp << line << "\n";
    fprintf(stderr, "%s%s\n", stamp, line.c_str());  // the app shows this in its dev terminal
    fflush(stderr);
}
