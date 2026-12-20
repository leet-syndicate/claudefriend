#pragma once
#include <thread>

// A hotkey made only of modifiers (e.g. Ctrl+Shift+Alt) can't use RegisterHotKey, so a low-level
// keyboard hook watches for it. It never swallows a key.

// Pure state machine behind the hook: feed it every key event.
class ModifierTracker {
public:
    // True the moment the held modifiers become exactly `wanted` (MOD_* flags). Key repeat and other keys don't re-fire.
    bool update(unsigned vk, bool down, unsigned wanted);
    unsigned held() const;       // MOD_* flags currently down
    void seed_from_keyboard();   // pick up modifiers already held when watching starts

private:
    bool down_[256]{};
};

// Runs the hook on its own thread: the engine's loop blocks while transcribing, and a stalled
// low-level hook would freeze keyboard input for the whole system.
class ModifierHook {
public:
    ~ModifierHook() { stop(); }
    // Posts `message` to `target_thread` each time exactly `wanted` becomes held.
    bool start(unsigned wanted, unsigned long target_thread, unsigned message);
    void stop();

private:
    std::thread thread_;
    unsigned long hook_thread_id_ = 0;
};
