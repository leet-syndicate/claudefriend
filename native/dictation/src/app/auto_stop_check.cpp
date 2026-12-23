// The background "are you done speaking?" transcription.
#include "app/auto_stop.hpp"

#include "core/log.hpp"
#include "core/system.hpp"

namespace {

constexpr unsigned long long kMinFreeMb = 700;

}  // namespace

void AutoStop::wait() {
    if (pending_.valid()) pending_.wait();
}

std::optional<std::string> AutoStop::take_transcript() {
    wait();
    if (!decided_ || !transcript_) return std::nullopt;
    return std::exchange(transcript_, std::nullopt);
}

void AutoStop::start_check(const std::vector<float>& audio) {
    checked_ = true;
    log_line("auto-stop: pause, checking what was said");
    if (sys::free_memory_mb() < kMinFreeMb) return;  // falls back to the plain timeout
    int threads = sys::plan_transcription().threads;
    // The check works on a copy, so the microphone keeps recording while Whisper runs.
    pending_ = std::async(std::launch::async, [this, copy = audio, threads, generation = generation_] {
        Check check{{}, false, generation};
        std::string error;
        check.ok = transcriber_.run(model_, copy, threads, options_, check.text, error);
        return check;
    });
}
