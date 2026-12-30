#include "app/engine.hpp"
#include "app/engine/messages.hpp"
#include "core/audio_format.hpp"
#include "core/protocol.hpp"
#include "core/system.hpp"
#include "input/typer.hpp"
#include "voice/commands.hpp"

namespace {

constexpr size_t kMinSamples = kSampleRate * 3 / 10;  // shorter = accidental tap
constexpr unsigned long long kMinFreeMb = 700;        // small-q5_1 needs roughly 500 MB

}  // namespace

void Engine::process(const std::vector<float>& samples) {
    if (samples.size() < kMinSamples) return proto::state("idle");

    std::string model, text, error;
    TranscribeOptions options;
    {
        std::lock_guard guard(lock_);
        model = model_path_;
        options = options_;
    }
    proto::state("transcribing");
    if (sys::free_memory_mb() < kMinFreeMb) return proto::error("Not enough free memory right now");
    sys::Budget budget = sys::plan_transcription();  // scales with the CPU and how busy it is
    {
        sys::PriorityScope scope(budget.background);
        if (!transcriber_.run(model, samples, budget.threads, options, text, error)) return proto::error(error);
    }
    deliver(text);
}

void Engine::deliver(const std::string& text) {
    bool commands, apps, spotify, rewrite;
    {
        std::lock_guard guard(lock_);
        commands = commands_enabled_;
        apps = app_commands_enabled_;
        spotify = spotify_enabled_;
        rewrite = rewrite_;
    }
    if (auto command = commands && !text.empty() ? match_command(text, apps, spotify) : std::nullopt) {
        proto::command(*command);  // the app runs it; nothing is typed
        proto::state("idle");
    } else if (text.empty()) {
        proto::state("idle");
    } else if (rewrite) {
        proto::rewrite(text);  // comes back as a "type" line
    } else {
        output_.push([this, text] { write_out(text); });
    }
}

// Runs on the output thread: waiting for held keys and pasting must not block the hotkey.
void Engine::write_out(const std::string& text) {
    wait_for_modifiers_released();
    if (!type_text(text)) return proto::error("Couldn't type into that window");
    if (!listening_) proto::state("idle");  // a new recording may already be on screen
}

// Transcribing blocks the message loop; presses that queued meanwhile are stale.
void Engine::drop_stale_hotkeys() {
    MSG msg;
    while (PeekMessageW(&msg, nullptr, WM_HOTKEY, WM_HOTKEY, PM_REMOVE)) {}
    while (PeekMessageW(&msg, nullptr, kModifierHotkey, kModifierHotkey, PM_REMOVE)) {}
}
