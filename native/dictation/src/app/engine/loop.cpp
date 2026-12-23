#include "app/engine.hpp"
#include "app/engine/messages.hpp"
#include "core/log.hpp"
#include "core/protocol.hpp"
#include "core/text.hpp"

#include <thread>

bool Engine::hold_mode() {
    std::lock_guard guard(lock_);
    return hold_mode_;
}

int Engine::run() {
    MSG msg;
    PeekMessageW(&msg, nullptr, 0, 0, PM_NOREMOVE);  // create this thread's queue before others post to it
    loop_thread_ = GetCurrentThreadId();
    std::thread(&Engine::read_commands, this).detach();
    wchar_t exe[MAX_PATH]{};
    GetModuleFileNameW(nullptr, exe, MAX_PATH);  // tells a dev build and the installed one apart in the log
    log_line("engine started, pid " + std::to_string(GetCurrentProcessId()) + ": " + to_utf8(exe));

    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        if (msg.message == WM_HOTKEY || msg.message == kModifierHotkey) {
            on_hotkey();
        } else if (msg.message == WM_TIMER && msg.wParam == timer_) {
            on_tick();
        } else if (msg.message == kPing) {
            proto::send("pong");
        } else if (msg.message == kEnable || msg.message == kDisable) {
            set_enabled(msg.message == kEnable);
        }
    }
    set_enabled(false);
    return 0;
}
