#include "app/engine.hpp"
#include "app/engine/messages.hpp"
#include "audio/devices.hpp"
#include "core/log.hpp"
#include "core/protocol.hpp"

void Engine::begin(bool wake) {
    log_line(std::string("begin listening") + (wake ? " (buzzword)" : ""));
    std::string mic, model, error;
    TranscribeOptions options;
    bool automatic;
    double scale;
    bool exclusive;
    {
        std::lock_guard guard(lock_);
        mic = microphone_;
        exclusive = exclusive_mic_;
        model = model_path_;
        options = options_;
        scale = auto_stop_scale_;
        automatic = wake || (auto_stop_enabled_ && !hold_mode_);  // hold mode already ends when you let go; a buzzword has no key to release
    }
    drop_wake_check();  // the transcriber is single-user
    wake_recorder_.reset();  // one microphone user at a time
    auto recorder = std::make_unique<Recorder>();
    if (!recorder->start(find_device(mic), error, exclusive ? &mic : nullptr)) return proto::error(error);
    recorder_ = std::move(recorder);
    listening_ = true;
    mic_samples_ = 0;
    mic_heard_ = std::chrono::steady_clock::now();
    started_ = std::chrono::steady_clock::now();
    auto_session_ = automatic;
    take_.begin(model, options);
    if (auto_session_) auto_stop_.begin(model, options, wake, scale);
    proto::state("listening");
}

std::vector<float> Engine::stop_recording() {
    std::vector<float> samples = recorder_->stop();
    recorder_.reset();
    listening_ = false;
    return samples;
}

void Engine::cancel() {
    held_ = false;
    auto_session_ = false;
    auto_stop_.wait();
    take_.reset();
    drop_wake_check();
    wake_recorder_.reset();
    if (recorder_) {
        stop_recording();
        proto::state("idle");
    }
    if (timer_) {
        KillTimer(nullptr, timer_);
        timer_ = 0;
    }
}

void Engine::finish() {
    std::vector<float> samples = stop_recording();
    auto_stop_.wait();  // the transcriber is free again once a running check is done
    std::optional<std::string> checked = auto_session_ ? auto_stop_.take_transcript() : std::nullopt;
    auto_session_ = false;
    if (take_.started()) {  // a long recording: most of it is transcribed already
        proto::state("transcribing");
        std::string error;
        auto answer_pings = [] {  // or the app would take a long finish for a hang and restart the engine
            MSG msg;
            while (PeekMessageW(&msg, nullptr, kPing, kPing, PM_REMOVE)) proto::send("pong");
        };
        std::string text = take_.finish(samples, checked, answer_pings, error);
        deliver(text);
        if (!error.empty()) proto::error("Part of that recording couldn't be transcribed: " + error);
    } else if (checked) {
        proto::state("transcribing");
        deliver(*checked);  // the pause check already transcribed exactly this audio
    } else {
        process(samples);
    }
    drop_stale_hotkeys();
}
