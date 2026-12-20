#include "input/modifier_hook.hpp"

#include <windows.h>

#include <future>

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

// Only the hook thread touches these, and only one ModifierHook runs at a time.
ModifierTracker g_tracker;
unsigned g_wanted = 0;
DWORD g_target = 0;
UINT g_message = 0;

LRESULT CALLBACK on_key(int code, WPARAM wparam, LPARAM lparam) {
    if (code == HC_ACTION) {
        const auto* key = reinterpret_cast<const KBDLLHOOKSTRUCT*>(lparam);
        bool down = wparam == WM_KEYDOWN || wparam == WM_SYSKEYDOWN;
        bool up = wparam == WM_KEYUP || wparam == WM_SYSKEYUP;
        // Injected keys count too (macros, remote tools). Our own typed text is VK_PACKET, never a modifier.
        if ((down || up) && g_tracker.update(key->vkCode, down, g_wanted)) {
            PostThreadMessageW(g_target, g_message, 0, 0);
        }
    }
    return CallNextHookEx(nullptr, code, wparam, lparam);
}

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

bool ModifierHook::start(unsigned wanted, unsigned long target_thread, unsigned message) {
    stop();
    std::promise<bool> ready;
    std::future<bool> installed = ready.get_future();
    thread_ = std::thread([&ready, this, wanted, target_thread, message] {
        g_tracker = ModifierTracker();
        g_tracker.seed_from_keyboard();
        g_wanted = wanted;
        g_target = target_thread;
        g_message = message;
        HHOOK hook = SetWindowsHookExW(WH_KEYBOARD_LL, on_key, GetModuleHandleW(nullptr), 0);
        MSG msg;
        PeekMessageW(&msg, nullptr, 0, 0, PM_NOREMOVE);  // create the queue before stop() posts WM_QUIT
        hook_thread_id_ = GetCurrentThreadId();
        ready.set_value(hook != nullptr);
        if (!hook) return;
        while (GetMessageW(&msg, nullptr, 0, 0) > 0) {}
        UnhookWindowsHookEx(hook);
    });
    if (installed.get()) return true;
    thread_.join();
    return false;
}

void ModifierHook::stop() {
    if (!thread_.joinable()) return;
    PostThreadMessageW(hook_thread_id_, WM_QUIT, 0, 0);
    thread_.join();
}
