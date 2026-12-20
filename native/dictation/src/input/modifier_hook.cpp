#include "input/modifier_hook.hpp"

#include <windows.h>



namespace {

unsigned flag_of(unsigned vk) {
    switch (vk) {
        case VK_CONTROL: case VK_LCONTROL: case VK_RCONTROL: return MOD_CONTROL;
        case VK_SHIFT: case VK_LSHIFT: case VK_RSHIFT: return MOD_SHIFT;
        case VK_MENU: case VK_LMENU: case VK_RMENU: return MOD_ALT;
        case VK_LWIN: case VK_RWIN: return MOD_WIN;
        default: return 0;
    }
}

constexpr unsigned kModifierKeys[] = {VK_LCONTROL, VK_RCONTROL, VK_LSHIFT, VK_RSHIFT, VK_LMENU, VK_RMENU, VK_LWIN, VK_RWIN};

}  // namespace

bool ModifierTracker::update(unsigned vk, bool down, unsigned wanted) {
    unsigned flag = flag_of(vk);
    if (!flag || vk >= 256) return false;  // other keys never change the modifier state
    unsigned before = held();
    down_[vk] = down;
    unsigned now = held();
    return down && now == wanted && before != wanted;
}

unsigned ModifierTracker::held() const {
    unsigned flags = 0;
    for (unsigned vk : kModifierKeys) {
        if (down_[vk]) flags |= flag_of(vk);
    }
    return flags;
}

void ModifierTracker::seed_from_keyboard() {
    for (unsigned vk : kModifierKeys) down_[vk] = (GetAsyncKeyState(int(vk)) & 0x8000) != 0;
}

// Polls the real keyboard state instead of hooking it: Windows silently removes a low-level hook
// whose callback is ever too slow (easy while Whisper saturates the CPU), and a hook misses key
// releases made in elevated windows, leaving stale state. Polling can't go stale.
bool ModifierHook::start(unsigned wanted, unsigned long target_thread, unsigned message) {
    stop();
    stopping_ = false;
    thread_ = std::thread([this, wanted, target_thread, message] {
        bool was_wanted = false;
        while (!stopping_) {
            ModifierTracker tracker;
            tracker.seed_from_keyboard();
            bool now = tracker.held() == wanted;
            // shortcut: a chord held under ~15 ms is missed; nobody presses keys that fast.
            if (now && !was_wanted) PostThreadMessageW(target_thread, message, 0, 0);
            was_wanted = now;
            Sleep(15);
        }
    });
    return true;
}

void ModifierHook::stop() {
    if (!thread_.joinable()) return;
    stopping_ = true;
    thread_.join();
}
