#include "app/engine.hpp"
#include "app/engine/match.hpp"
#include "audio/devices.hpp"
#include "core/audio_format.hpp"
#include "core/log.hpp"
#include "core/protocol.hpp"

namespace {

constexpr double kWakePauseSeconds = 0.6;  // quiet this long after speech: was that the buzzword?
constexpr double kWakeIdleSeconds = 2.0;  // restart the idle recording often: the pre-speech silence counts toward the limit below
constexpr size_t kWakeMaxSamples = kSampleRate * 4;  // longer than a buzzword phrase: just talking, not worth a Whisper run
constexpr double kWakeMinSpeechSeconds = 0.25;  // less loud time than this is noise, not a word
constexpr size_t kMonitorSamples = kSampleRate * 10;  // no buzzword: the audio is only checked, drop it often

}  // namespace

bool Engine::wake_wanted() { return registered_; }

// Idle listening while dictation is on: notices a muted microphone at once, and hears the buzzword.
void Engine::update_wake() {
    std::string mic;
    bool want;
    {
        std::lock_guard guard(lock_);
        mic = microphone_;
        want = registered_;
    }
    if (!want || recorder_) return void(wake_recorder_.reset());
    if (wake_recorder_ || std::chrono::steady_clock::now() < wake_retry_) return;
    auto recorder = std::make_unique<Recorder>();
    std::string error;
    if (!recorder->start(find_device(mic), error)) {
        // Called every tick: retry slowly and tell the app once, or the error flood freezes its UI.
        wake_retry_ = std::chrono::steady_clock::now() + std::chrono::seconds(5);
        if (!wake_error_sent_) proto::error(error);
        if (silence_.lost()) proto::send("mic\tsilent");
        wake_error_sent_ = true;
        return;
    }
    wake_error_sent_ = false;
    wake_recorder_ = std::move(recorder);
    mic_samples_ = 0;
    mic_heard_ = std::chrono::steady_clock::now();
    log_line("microphone listener started");
    wake_endpointer_ = Endpointer();
    ensure_timer();
}

void Engine::wake_tick() {
    wake_recorder_->poll();
    if (mic_stalled(*wake_recorder_)) {
        log_line("microphone sent no audio, reopening it");
        wake_recorder_.reset();  // update_wake opens it again
        return;
    }
    const std::vector<float>& audio = wake_recorder_->samples();
    bool buzzword;
    {
        std::lock_guard guard(lock_);
        buzzword = !buzzword_.empty();
    }
    if (!buzzword) {
        if (audio.size() > kMonitorSamples) wake_recorder_.reset();
        return;
    }
    wake_endpointer_.update(audio);
    double quiet = wake_endpointer_.silence_seconds();
    if (wake_endpointer_.heard_speech() && quiet >= kWakePauseSeconds) {
        if (wake_endpointer_.speech_seconds() < kWakeMinSpeechSeconds) {
            wake_recorder_.reset();  // a click or cough: no Whisper run, and it must not burn the cooldown
        } else if (std::chrono::steady_clock::now() < wake_next_check_) {
            ++wake_skipped_;  // too soon after the last check: drop it
            wake_recorder_.reset();
        } else {
            hear_wake();
        }
    } else if ((!wake_endpointer_.heard_speech() && quiet > kWakeIdleSeconds) || audio.size() > kWakeMaxSamples) {
        wake_recorder_.reset();  // update_wake starts a fresh one
    }
}
