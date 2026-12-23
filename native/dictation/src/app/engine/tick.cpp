#include <windows.h>

#include "app/engine.hpp"
#include "core/log.hpp"
#include "core/protocol.hpp"

namespace {

constexpr UINT kTickMs = 20;  // drains the microphone and watches for key release

}  // namespace

void Engine::ensure_timer() {
    if (!timer_) {
        timer_ = SetTimer(nullptr, 0, kTickMs, nullptr);
        last_tick_ = {};
    }
}

void Engine::log_health() {
    auto now = std::chrono::steady_clock::now();
    auto since = [&](auto from) { return std::chrono::duration_cast<std::chrono::milliseconds>(now - from).count(); };
    if (last_tick_ != std::chrono::steady_clock::time_point{} && since(last_tick_) > 300)
        log_line("health: message loop was blocked for " + std::to_string(since(last_tick_)) + " ms (hotkey presses wait during this)");
    last_tick_ = now;
    if (last_stats_ == std::chrono::steady_clock::time_point{} || since(last_stats_) >= 5000) {
        last_stats_ = now;
        FILETIME created, exited, kernel, user;
        GetProcessTimes(GetCurrentProcess(), &created, &exited, &kernel, &user);
        auto seconds = [](FILETIME t) { return double((unsigned long long)t.dwHighDateTime << 32 | t.dwLowDateTime) / 1e7; };
        char line[200];
        snprintf(line, sizeof line, "health: cpu %.1fs total, recording=%d wake_listening=%d wake_check_running=%d checks=%d skipped=%d",
                 seconds(kernel) + seconds(user), recorder_ != nullptr, wake_recorder_ != nullptr, wake_check_.valid(), wake_checks_,
                 wake_skipped_);
        log_line(line);
        if (silence_.silent) proto::send("mic\tsilent");  // repeated: the island may have loaded late
    }
}

void Engine::on_tick() {
    log_health();
    if (recorder_) {
        recorder_->poll();
        if (mic_stalled(*recorder_)) {
            finish();  // never throw away what was already said
            proto::error("The microphone stopped sending audio. Typed what was captured.");
            return;
        }
        if (size_t done = take_.tick(recorder_->samples())) {
            recorder_->discard(done);
            auto_stop_.discard(done);
            mic_samples_ -= done < mic_samples_ ? done : mic_samples_;
        }
        if (auto_session_) {
            AutoStop::Action action = auto_stop_.tick(recorder_->samples());
            if (action == AutoStop::Action::Stop) finish();
            else if (action == AutoStop::Action::Cancel) cancel();
        }
    }
    if (held_ && !hotkey_down()) {
        held_ = false;
        if (hold_mode() && recorder_) finish();
    }
    int limit = limit_minutes_;  // off unless the user set one
    if (recorder_ && limit && std::chrono::steady_clock::now() - started_ > std::chrono::minutes(limit)) {
        finish();
        proto::error("Stopped at your " + std::to_string(limit) + " minute limit.");
    }
    if (!recorder_) {
        if (wake_check_.valid()) {
            if (wake_check_.wait_for(std::chrono::seconds(0)) == std::future_status::ready && wake_check_.get()) begin(true);
        } else if (wake_recorder_) {
            wake_tick();
        }
        if (!wake_check_.valid()) update_wake();
    }
    if (timer_ && !held_ && !recorder_ && !wake_recorder_ && !wake_check_.valid() && !wake_wanted()) {
        KillTimer(nullptr, timer_);
        timer_ = 0;
    }
}
