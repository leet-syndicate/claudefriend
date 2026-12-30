#include "app/engine.hpp"
#include "app/engine/messages.hpp"
#include "core/text.hpp"

#include <iostream>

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
        } else if (command == "ping") {
            PostThreadMessageW(loop_thread_, kPing, 0, 0);
        } else if (command == "type") {
            output_.push([this, text = unescape(arg)] { write_out(text); });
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
            } else if (command == "rewrite") {
                rewrite_ = arg == "1";
            } else if (command == "developer") {
                developer_ = arg == "1";
                options_.prompt = developer_ ? whisper_prompt(vocabulary_) : "";
            } else if (command == "vocabulary") {
                vocabulary_ = arg;
                options_.prompt = developer_ ? whisper_prompt(arg) : "";
            } else if (command == "appcommands") {
                app_commands_enabled_ = arg == "1";
            } else if (command == "spotify") {
                spotify_enabled_ = arg == "1";
            } else if (command == "autostopspeed") {
                auto_stop_scale_ = arg == "quick" ? 0.6 : arg == "patient" ? 1.6 : 1.0;
            } else if (command == "buzzwordmatch") {
                wake_tolerance_percent_ = arg == "strict" ? 30 : arg == "lenient" ? 70 : 50;
            } else if (command == "limit") {
                limit_minutes_ = std::atoi(arg.c_str());
            } else if (command == "buzzword") {
                buzzword_ = arg;
            }
        }
    }
    PostThreadMessageW(loop_thread_, WM_QUIT, 0, 0);  // also covers the parent dying (stdin EOF)
    // A hung loop never sees WM_QUIT, and an orphan would keep the hotkey and microphone.
    Sleep(3000);
    ExitProcess(0);
}
