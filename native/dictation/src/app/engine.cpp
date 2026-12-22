#include "app/engine.hpp"

#include <windows.h>

#include <algorithm>
#include <cwctype>
#include <iostream>
#include <thread>

#include "voice/commands.hpp"
#include "audio/devices.hpp"
#include "core/log.hpp"
#include "core/protocol.hpp"
#include "core/system.hpp"
#include "core/text.hpp"
#include "input/typer.hpp"
#include "speech/cleanup.hpp"

namespace {

constexpr UINT kEnable = WM_APP + 1, kDisable = WM_APP + 2;
constexpr UINT kModifierHotkey = WM_APP + 3;  // posted by the modifier hook
constexpr int kHotkeyId = 1;
constexpr UINT kTickMs = 20;  // drains the microphone and watches for key release
constexpr size_t kMinSamples = kSampleRate * 3 / 10;  // shorter = accidental tap
constexpr unsigned long long kMinFreeMb = 700;        // small-q5_1 needs roughly 500 MB
constexpr double kWakePauseSeconds = 0.6;  // quiet this long after speech: was that the buzzword?
constexpr double kWakeIdleSeconds = 2.0;  // restart the idle recording often: the pre-speech silence counts toward the limit below
constexpr size_t kWakeMaxSamples = kSampleRate * 4;  // longer than a buzzword phrase: just talking, not worth a Whisper run
constexpr auto kWakeCooldown = std::chrono::seconds(1);  // at most one Whisper run per this long, however noisy the room
constexpr double kWakeMinSpeechSeconds = 0.25;  // less loud time than this is noise, not a word
constexpr size_t kWakeSlackLetters = 10;  // extra letters Whisper may add around the buzzword ("okay", "so")
constexpr int kWakeThreads = 2;  // a background check must never hog the machine
constexpr auto kMaxListening = std::chrono::seconds(120);

bool down(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }

std::wstring letters(const std::string& utf8) {
    std::wstring out;
    for (wchar_t c : to_wide(utf8))
        if (iswalnum(c)) out += wchar_t(towlower(c));
    return out;
}

// Does `want` appear in `heard`, allowing about half of its letters to be misheard ("cloud" for "claude")?
// Approximate substring search (Sellers): the match may start and end anywhere in `heard`.
bool sounds_like(const std::wstring& heard, const std::wstring& want, size_t tolerance_percent) {
    if (want.empty()) return false;
    size_t allowed = (want.size() * tolerance_percent + 99) / 100;
    std::vector<size_t> row(want.size() + 1);
    for (size_t i = 0; i <= want.size(); ++i) row[i] = i;
    size_t best = row[want.size()];
    for (wchar_t c : heard) {
        size_t diagonal = row[0];  // row[0] stays 0: a match may begin at any position
        for (size_t i = 1; i <= want.size(); ++i) {
            size_t above = row[i];
            row[i] = std::min({row[i - 1] + 1, above + 1, diagonal + (want[i - 1] == c ? 0 : 1)});
            diagonal = above;
        }
        best = std::min(best, row[want.size()]);
    }
    return best <= allowed;
}

}  // namespace

bool Engine::hold_mode() {
    std::lock_guard guard(lock_);
    return hold_mode_;
}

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
    }
}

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

void Engine::on_tick() {
    log_health();
    if (recorder_) {
        recorder_->poll();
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
    if (recorder_ && std::chrono::steady_clock::now() - started_ > kMaxListening) finish();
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

bool Engine::wake_wanted() {
    std::lock_guard guard(lock_);
    return registered_ && !buzzword_.empty();
}

// Idle listening for the buzzword; only runs while dictation is on and a buzzword is set.
void Engine::update_wake() {
    std::string mic;
    bool want;
    {
        std::lock_guard guard(lock_);
        mic = microphone_;
        want = registered_ && !buzzword_.empty();
    }
    if (!want || recorder_) return void(wake_recorder_.reset());
    if (wake_recorder_ || std::chrono::steady_clock::now() < wake_retry_) return;
    auto recorder = std::make_unique<Recorder>();
    std::string error;
    if (!recorder->start(find_device(mic), error)) {
        // Called every tick: retry slowly and tell the app once, or the error flood freezes its UI.
        wake_retry_ = std::chrono::steady_clock::now() + std::chrono::seconds(5);
        if (!wake_error_sent_) proto::error(error);
        wake_error_sent_ = true;
        return;
    }
    wake_error_sent_ = false;
    wake_recorder_ = std::move(recorder);
    log_line("buzzword listener started");
    wake_endpointer_ = Endpointer();
    ensure_timer();
}

void Engine::wake_tick() {
    wake_recorder_->poll();
    const std::vector<float>& audio = wake_recorder_->samples();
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
    started_ = std::chrono::steady_clock::now();
    auto_session_ = automatic;
    if (auto_session_) auto_stop_.begin(model, options, wake, scale);
    proto::state("listening");
}

std::vector<float> Engine::stop_recording() {
    std::vector<float> samples = recorder_->stop();
    recorder_.reset();
    return samples;
}

void Engine::cancel() {
    held_ = false;
    auto_session_ = false;
    auto_stop_.wait();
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
    if (checked) {
        proto::state("transcribing");
        deliver(*checked);  // the pause check already transcribed exactly this audio
    } else {
        process(samples);
    }
    drop_stale_hotkeys();
}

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
    bool commands, apps, failed = false;
    Rewrite rewrite;
    {
        std::lock_guard guard(lock_);
        commands = commands_enabled_;
        apps = app_commands_enabled_;
        rewrite = rewrite_;
    }
    if (auto command = commands && !text.empty() ? match_command(text, apps) : std::nullopt) {
        proto::command(*command);  // the app runs it; nothing is typed
    } else if (!text.empty()) {
        std::string typed = text;
        // A dictated command is short ("git status"), so code conversion starts at two words.
        if (rewrite.on() && worth_cleaning(text, rewrite.converts() ? 2 : 4)) {
            auto cleaned = clean_speech(text, rewrite);
            failed = !cleaned;
            if (cleaned) typed = *cleaned;
        }
        wait_for_modifiers_released();
        if (!type_text(typed)) return proto::error("Couldn't type into that window");
    }
    if (failed) return proto::error("Speech cleanup failed, typed as spoken. Is Claude Code signed in?");
    proto::state("idle");
}

// Transcribing blocks the message loop; presses that queued meanwhile are stale.
void Engine::drop_stale_hotkeys() {
    MSG msg;
    while (PeekMessageW(&msg, nullptr, WM_HOTKEY, WM_HOTKEY, PM_REMOVE)) {}
    while (PeekMessageW(&msg, nullptr, kModifierHotkey, kModifierHotkey, PM_REMOVE)) {}
}

void Engine::read_commands() {
    std::string line;
    while (std::getline(std::cin, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        size_t tab = line.find('\t');
        std::string command = line.substr(0, tab);
        std::string arg = tab == std::string::npos ? "" : line.substr(tab + 1);

        if (command == "enable") {
            PostThreadMessageW(loop_thread_, kEnable, 0, 0);
        } else if (command == "disable") {
            PostThreadMessageW(loop_thread_, kDisable, 0, 0);
        } else if (command == "quit") {
            break;
        } else {
            std::lock_guard guard(lock_);
            if (command == "model") model_path_ = arg;
            else if (command == "mic") microphone_ = arg;
            else if (command == "exclusive") exclusive_mic_ = arg == "1";
            else if (command == "mode") hold_mode_ = arg == "hold";
            else if (command == "language") options_.language = arg.empty() ? "auto" : arg;
            else if (command == "translate") options_.translate = arg == "1";
            else if (command == "compute") options_.gpu = arg != "cpu";  // "auto" and "gpu" both use it if present
            else if (command == "hotkey") {
                if (auto parsed = parse_hotkey(arg)) hotkey_ = *parsed, hotkey_name_ = arg;
            } else if (command == "commands") {
                commands_enabled_ = arg == "1";
            } else if (command == "autostop") {
                auto_stop_enabled_ = arg == "1";
            } else if (command == "natural") {
                rewrite_.natural = arg == "1";
            } else if (command == "format") {
                rewrite_.format = arg;
            } else if (command == "developer") {
                rewrite_.developer = arg == "1";
                options_.prompt = rewrite_.developer ? whisper_prompt(rewrite_.vocabulary) : "";
            } else if (command == "vocabulary") {
                rewrite_.vocabulary = arg;
                options_.prompt = rewrite_.developer ? whisper_prompt(arg) : "";
            } else if (command == "devcode") {
                rewrite_.code = arg == "1";
            } else if (command == "devprompt") {
                rewrite_.optimize = arg == "1";
            } else if (command == "appcommands") {
                app_commands_enabled_ = arg == "1";
            } else if (command == "autostopspeed") {
                auto_stop_scale_ = arg == "quick" ? 0.6 : arg == "patient" ? 1.6 : 1.0;
            } else if (command == "buzzwordmatch") {
                wake_tolerance_percent_ = arg == "strict" ? 30 : arg == "lenient" ? 70 : 50;
            } else if (command == "buzzword") {
                buzzword_ = arg;
            }
        }
    }
    PostThreadMessageW(loop_thread_, WM_QUIT, 0, 0);  // also covers the parent dying (stdin EOF)
}

int Engine::run() {
    MSG msg;
    PeekMessageW(&msg, nullptr, 0, 0, PM_NOREMOVE);  // create this thread's queue before others post to it
    loop_thread_ = GetCurrentThreadId();
    std::thread(&Engine::read_commands, this).detach();

    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        if (msg.message == WM_HOTKEY || msg.message == kModifierHotkey) {
            on_hotkey();
        } else if (msg.message == WM_TIMER && msg.wParam == timer_) {
            on_tick();
        } else if (msg.message == kEnable || msg.message == kDisable) {
            set_enabled(msg.message == kEnable);
        }
    }
    set_enabled(false);
    return 0;
}