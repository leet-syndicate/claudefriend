#include "app/engine.hpp"
#include "app/engine/match.hpp"
#include "core/audio_format.hpp"
#include "core/log.hpp"
#include "core/system.hpp"

namespace {

constexpr size_t kMinSamples = kSampleRate * 3 / 10;  // shorter = accidental tap
constexpr unsigned long long kMinFreeMb = 700;        // small-q5_1 needs roughly 500 MB
constexpr auto kWakeCooldown = std::chrono::seconds(1);  // at most one Whisper run per this long, however noisy the room
constexpr size_t kWakeSlackLetters = 10;  // extra letters Whisper may add around the buzzword ("okay", "so")
constexpr int kWakeThreads = 2;  // a background check must never hog the machine

}  // namespace

// An utterance ended: if it starts with the buzzword, listen like toggle mode with auto-stop.
void Engine::hear_wake() {
    std::vector<float> samples = wake_recorder_->stop();
    wake_recorder_.reset();
    std::string model, buzzword;
    TranscribeOptions options;
    size_t tolerance;
    {
        std::lock_guard guard(lock_);
        model = model_path_;
        options = options_;
        buzzword = buzzword_;
        tolerance = wake_tolerance_percent_;
    }
    options.translate = false;  // the buzzword is matched in the spoken language
    options.prompt.clear();     // a vocabulary hint would tempt it to hear words in noise
    if (samples.size() < kMinSamples || sys::free_memory_mb() < kMinFreeMb) return;
    sys::Budget budget = sys::plan_transcription();
    budget.threads = std::min(budget.threads, kWakeThreads);
    budget.background = true;
    wake_next_check_ = std::chrono::steady_clock::now() + kWakeCooldown;
    ++wake_checks_;
    // A blocked message loop stalls the keyboard hook, and Windows then drops the hotkey for good.
    wake_check_ = std::async(std::launch::async, [this, samples = std::move(samples), model, options, buzzword, budget, tolerance] {
        std::string text, error;
        sys::PriorityScope scope(budget.background);
        auto started = std::chrono::steady_clock::now();
        if (!transcriber_.run(model, samples, budget.threads, options, text, error)) return false;
        // The utterance must be (about) just the buzzword, spelled roughly right: a longer sentence or an empty buzzword is no match.
        std::wstring heard = letters(text), want = letters(buzzword);
        bool match = heard.size() <= want.size() + kWakeSlackLetters && sounds_like(heard, want, tolerance);
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - started).count();
        log_line("buzzword check: " + std::to_string(samples.size() / (kSampleRate / 10) / 10.0).substr(0, 4) + "s of audio, " +
                 std::to_string(ms) + " ms, " + (match ? "match" : "no match"));  // never the words themselves
        return match;
    });
}

void Engine::drop_wake_check() {
    if (wake_check_.valid()) wake_check_.get();
}
