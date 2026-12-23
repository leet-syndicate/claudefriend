#include "app/selftest.hpp"

#include <iostream>

#include <cmath>
#include <vector>

#include "core/text.hpp"
#include "speech/prompt.hpp"
#include "speech/endpointer.hpp"
#include "speech/utterance.hpp"

int run_selftest() {
    int failures = 0;
    auto check = [&](bool ok, const char* what) {
        std::cout << (ok ? "ok   " : "FAIL ") << what << "\n";
        failures += !ok;
    };

    test_commands_and_hotkeys(check);

    check(looks_finished("I wrote the report."), "utterance: full stop is finished");
    check(looks_finished("Das ist ein Test der Diktierfunktion."), "utterance: German sentence is finished");
    check(looks_finished("Is that okay?"), "utterance: question is finished");
    check(!looks_finished("I wrote the report and"), "utterance: dangling and is unfinished");
    check(!looks_finished("I wrote the report and."), "utterance: dangling word with a period is unfinished");
    check(!looks_finished("So the idea is,"), "utterance: trailing comma is unfinished");
    check(!looks_finished("Well..."), "utterance: trailing dots are unfinished");
    check(!looks_finished("I wrote the report and then"), "utterance: long, no closing punctuation is unfinished");
    check(looks_finished("open Chrome"), "utterance: short command without punctuation is finished");
    check(looks_finished(""), "utterance: nothing said is finished");

    check(single_line(L"One.\n\nTwo.") == L"One. Two.", "typing: a terminal gets one line");

    std::string hint = whisper_prompt("ClaudeFriend, ggml");
    check(hint.ends_with("ClaudeFriend, ggml."), "developer: own vocabulary comes last in the Whisper hint");

    auto tone = [](std::vector<float>& audio, int ms) {
        for (int i = 0; i < ms * 16; ++i) audio.push_back(0.1f * std::sin(0.05f * float(i)));
    };
    auto quiet = [](std::vector<float>& audio, int ms) { audio.insert(audio.end(), ms * 16, 0.001f); };
    std::vector<float> audio;
    quiet(audio, 500), tone(audio, 1000), quiet(audio, 1500);
    Endpointer pause;
    pause.update(audio);
    check(pause.heard_speech(), "endpointer: hears speech");
    check(pause.silence_seconds() > 1.4 && pause.silence_seconds() < 1.6, "endpointer: measures the pause");
    std::vector<float> silent;
    quiet(silent, 3000);
    Endpointer nobody;
    nobody.update(silent);
    check(!nobody.heard_speech(), "endpointer: silence is not speech");
    return failures;
}
