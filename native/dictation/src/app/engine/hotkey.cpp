#include "app/engine.hpp"
#include "app/engine/messages.hpp"
#include "core/log.hpp"
#include "core/protocol.hpp"

namespace {

constexpr int kHotkeyId = 1;
bool down(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }

}  // namespace

// For a modifiers-only hotkey, "the key is down" means every one of its modifiers is.
bool Engine::hotkey_down() const {
    const Hotkey& key = registered_hotkey_;
    if (key.vk) return down(int(key.vk));
    return (!(key.modifiers & MOD_CONTROL) || down(VK_CONTROL)) && (!(key.modifiers & MOD_SHIFT) || down(VK_SHIFT)) &&
           (!(key.modifiers & MOD_ALT) || down(VK_MENU)) && (!(key.modifiers & MOD_WIN) || down(VK_LWIN) || down(VK_RWIN));
}

void Engine::release_hotkey() {
    if (registered_hotkey_.vk) UnregisterHotKey(nullptr, kHotkeyId);
    else modifier_hook_.stop();
}

void Engine::set_enabled(bool enable) {
    Hotkey wanted;
    std::string name;
    {
        std::lock_guard guard(lock_);
        wanted = hotkey_;
        name = hotkey_name_;
    }
    bool changed = registered_ && (wanted.modifiers != registered_hotkey_.modifiers || wanted.vk != registered_hotkey_.vk);
    if (changed) {  // the user picked a new key combo while dictation was on
        cancel();
        release_hotkey();
        registered_ = false;
    }
    if (enable && !registered_) {
        // No MOD_NOREPEAT: with it Windows delivers held-key repeats to the focused app as
        // typed letters. Without it they become (swallowed) hotkey messages we ignore.
        registered_ = wanted.vk ? RegisterHotKey(nullptr, kHotkeyId, wanted.modifiers, wanted.vk)
                                : modifier_hook_.start(wanted.modifiers, loop_thread_, kModifierHotkey);
        if (!registered_) {
            proto::send("ack\tenable\terror\t" + (wanted.vk ? name + " is already used by another app" : "Couldn't watch the keyboard for " + name));
            return;
        }
        registered_hotkey_ = wanted;
    } else if (!enable && registered_) {
        cancel();
        release_hotkey();
        registered_ = false;
    }
    drop_wake_check();
    wake_recorder_.reset();  // the microphone or buzzword may have changed
    wake_retry_ = {};
    reset_silence();
    if (!enable) return;
    proto::send("ack\tenable\tok");
    update_wake();
    if (recorder_) return;  // mid-session: the model reloads lazily if the compute setting changed

    // After the ack so Settings answers instantly; a hotkey press meanwhile just queues.
    std::string model, error;
    TranscribeOptions options;
    {
        std::lock_guard guard(lock_);
        model = model_path_;
        options = options_;
    }
    if (!transcriber_.load(model, options.gpu, error)) proto::error(error);
}

void Engine::on_hotkey() {
    if (held_) return;  // auto-repeat of a press we already handled
    log_line(std::string("hotkey pressed, ") + (recorder_ ? "listening -> stopping" : "starting to listen"));
    held_ = true;
    ensure_timer();
    if (!hold_mode()) {
        if (recorder_) finish();
        else begin();
    } else if (!recorder_) {
        begin();  // hold mode ends in on_tick, when the key is released
    }
}
