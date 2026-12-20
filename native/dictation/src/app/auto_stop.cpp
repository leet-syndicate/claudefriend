#include "app/auto_stop.hpp"

#include <algorithm>
#include <chrono>

#include "core/audio_format.hpp"
#include "core/log.hpp"
#include "core/system.hpp"
#include "speech/utterance.hpp"

namespace {

constexpr double kPauseSeconds = 0.7;       // quiet this long: ask whether you are done
constexpr double kFinishedSeconds = 1.5;    // it reads finished: still wait this long, sentences have gaps
constexpr double kQuickPauseSeconds = 0.5;     // buzzword sessions: no key to release, so react sooner
constexpr double kQuickFinishedSeconds = 0.8;
constexpr double kPatienceSeconds = 5.0;    // you sounded unfinished: wait this long in total
constexpr double kFallbackSeconds = 1.5;    // the check could not run: plain silence timeout
constexpr double kNoSpeechSeconds = 8.0;    // nothing was said at all: give up
constexpr unsigned long long kMinFreeMb = 700;

}  // namespace

void AutoStop::begin(const std::string& model, const TranscribeOptions& options, bool quick, double scale) {
    quick_ = quick;
    scale_ = scale;
    wait();
    endpointer_ = Endpointer();
    model_ = model;
    options_ = options;
    pending_ = {};
    transcript_.reset();
    checked_ = decided_ = false;
    ++generation_;
    last_log_ = 0;
    log_line("auto-stop: listening");
}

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

AutoStop::Action AutoStop::tick(const std::vector<float>& audio) {
    endpointer_.update(audio);
    if (size_t second = audio.size() / (kSampleRate / 2); second != last_log_) {  // twice a second
        last_log_ = second;
        char line[160];
        snprintf(line, sizeof line, "auto-stop: level %.4f threshold %.4f speech %d silence %.1fs", endpointer_.level(),
                 endpointer_.threshold(), endpointer_.heard_speech(), endpointer_.silence_seconds());
        log_line(line);
    }
    if (!endpointer_.heard_speech()) {
        if (endpointer_.silence_seconds() <= kNoSpeechSeconds) return Action::None;
        log_line("auto-stop: cancelled, no speech heard");
        return Action::Cancel;
    }

    double silence = endpointer_.silence_seconds();
    if (silence < scale_ * (quick_ ? kQuickPauseSeconds : kPauseSeconds)) {  // still talking (or only a breath): forget any earlier check
        if (checked_) ++generation_;
        checked_ = false;
        transcript_.reset();
        return Action::None;
    }

    if (pending_.valid() && pending_.wait_for(std::chrono::seconds(0)) == std::future_status::ready) {
        Check check = pending_.get();
        if (check.ok && check.generation == generation_) transcript_ = check.text;
        log_line(std::string("auto-stop: check ") + (check.ok ? "done, " : "failed, ") + std::to_string(check.text.size()) +
                 " bytes, finished=" + std::to_string(looks_finished(check.text)) +
                 (check.generation == generation_ ? "" : " (stale)"));
    }
    if (!checked_ && !pending_.valid()) start_check(audio);  // a stale check may still be running

    if (transcript_) {
        bool finished = looks_finished(*transcript_);
        // Unfinished: you are probably thinking, wait longer. Finished: a shorter wait is enough.
        if (silence < scale_ * (finished ? (quick_ ? kQuickFinishedSeconds : kFinishedSeconds) : kPatienceSeconds)) return Action::None;
        decided_ = true;
        log_line(finished ? "auto-stop: stop, it read as finished" : "auto-stop: stop, waited long enough");
        return Action::Stop;
    }
    if (!pending_.valid() && silence >= scale_ * kFallbackSeconds) {  // no check available
        log_line("auto-stop: stop, plain silence timeout");
        return Action::Stop;
    }
    return Action::None;
}
