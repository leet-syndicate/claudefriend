#pragma once
#include <atomic>
#include <chrono>
#include <future>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

#include "app/auto_stop.hpp"
#include "app/long_take.hpp"
#include "app/output_queue.hpp"
#include "app/silence.hpp"
#include "input/hotkey.hpp"
#include "input/modifier_hook.hpp"
#include "speech/prompt.hpp"
#include "audio/recorder.hpp"
#include "speech/endpointer.hpp"
#include "speech/transcriber.hpp"

// Owns the global hotkey and runs record -> transcribe -> type cycles.
// Toggle mode: press starts listening, the next press stops. Hold mode: listen while held.
class Engine {
public:
    int run();  // blocks on the Win32 message loop until told to quit

private:
    void read_commands();  // stdin thread
    void set_enabled(bool enable);
    void on_hotkey();
    void on_tick();
    void begin(bool wake = false);  // wake: started by the buzzword, always ends by itself
    void update_wake();
    void wake_tick();
    void hear_wake();
    void drop_wake_check();  // waits for a running buzzword check and discards it
    void finish();
    void cancel();
    void process(const std::vector<float>& samples);
    void deliver(const std::string& text);  // run it as a voice command or type it
    void write_out(const std::string& text);
    bool mic_stalled(const Recorder& recorder);  // also watches for a muted microphone
    void reset_silence();
    std::vector<float> stop_recording();
    bool hold_mode();
    void ensure_timer();
    void drop_stale_hotkeys();
    void release_hotkey();
    bool hotkey_down() const;

    std::mutex lock_;  // guards the settings below, which the stdin thread writes
    std::string model_path_, microphone_, buzzword_;
    bool exclusive_mic_ = false;  // listening keeps the microphone from other apps
    bool hold_mode_ = false, commands_enabled_ = false, app_commands_enabled_ = false, auto_stop_enabled_ = false;
    bool spotify_enabled_ = false;
    bool rewrite_ = false;  // the app edits the text with a local AI model before it is typed
    bool developer_ = false;  // prime Whisper with technical terms and vocabulary_
    std::string vocabulary_;
    double auto_stop_scale_ = 1.0;  // multiplies every auto-stop wait: quick < 1 < patient
    std::atomic<int> limit_minutes_{0};  // 0: talk as long as you like
    size_t wake_tolerance_percent_ = 50;  // share of the buzzword letters that may be misheard
    TranscribeOptions options_;

    Transcriber transcriber_;
    AutoStop auto_stop_{transcriber_};
    LongTake take_{transcriber_};
    bool auto_session_ = false;           // this recording ends by itself when you stop speaking
    std::unique_ptr<Recorder> recorder_;  // non-null while listening
    std::unique_ptr<Recorder> wake_recorder_;  // non-null while idle and dictation is on
    Endpointer wake_endpointer_;
    std::chrono::steady_clock::time_point wake_retry_;  // the microphone was busy: don't retry before this
    bool wake_error_sent_ = false;
    std::chrono::steady_clock::time_point wake_next_check_;
    bool wake_wanted();
    void log_health();  // stall detector and a periodic CPU / state line
    std::chrono::steady_clock::time_point last_tick_{}, last_stats_{};
    int wake_checks_ = 0, wake_skipped_ = 0;
    std::future<bool> wake_check_;  // Whisper runs off the message loop: it also serves the keyboard hook
    std::chrono::steady_clock::time_point started_;
    unsigned long loop_thread_ = 0;
    unsigned long long timer_ = 0;  // runs while listening or while the hotkey is held
    std::string hotkey_name_ = "Ctrl+Shift+D";  // guarded by lock_
    Hotkey hotkey_ = *parse_hotkey("Ctrl+Shift+D");  // as requested; guarded by lock_
    Hotkey registered_hotkey_{0, 0};
    ModifierHook modifier_hook_;  // watches a modifiers-only hotkey
    bool registered_ = false;
    bool held_ = false;  // the hotkey's key is physically down
    std::atomic<bool> listening_{false};  // read by the output thread
    size_t mic_samples_ = 0;  // audio received so far by the open recorder
    std::chrono::steady_clock::time_point mic_heard_;
    SilenceWatch silence_;
    OutputQueue output_;
};
