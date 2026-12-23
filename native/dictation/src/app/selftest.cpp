#include "app/long_take.hpp"
#include "app/selftest.hpp"
#include "app/silence.hpp"

#include <iostream>

#include <algorithm>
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

    check(unescape("a\\nb C:\\\\new") == "a\nb C:\\new", "protocol: newlines and backslashes survive");

    std::vector<float> speech(16000 * 10, 0.2f);
    std::fill(speech.begin() + 16000 * 6, speech.begin() + 16000 * 7, 0.0f);
    size_t cut = quiet_cut(speech, 16000 * 4, 16000 * 9);
    check(cut > 16000 * 6 && cut < 16000 * 7, "long take: cuts in the pause");

    SilenceWatch watch, gone;
    check(gone.lost() && !gone.lost(), "mic: a lost device is reported once");
    std::vector<float> muted(SilenceWatch::kSamples, 0.0f), noise(160, 0.0005f);
    check(!watch.feed(muted.data(), muted.data() + muted.size() - 1), "mic: a short gap is not muted");
    check(watch.feed(muted.data(), muted.data() + muted.size()) && watch.silent, "mic: exact silence is muted");
    check(watch.feed(noise.data(), noise.data() + noise.size()) && !watch.silent, "mic: room noise clears it");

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
