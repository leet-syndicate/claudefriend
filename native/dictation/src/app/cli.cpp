#include "app/cli.hpp"

#include <chrono>
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <thread>

#include "app/auto_stop.hpp"
#include "app/selftest.hpp"
#include "audio/devices.hpp"
#include "core/audio_format.hpp"
#include "core/protocol.hpp"
#include "core/system.hpp"
#include "core/text.hpp"
#include "speech/cleanup.hpp"
#include "speech/gpu.hpp"
#include "speech/transcriber.hpp"
#include "speech/wav.hpp"

namespace {

bool is(int argc, char** argv, const char* flag, int min_args = 0) {
    return argc > 1 && argc > min_args && std::strcmp(argv[1], flag) == 0;
}

int transcribe_file(int argc, char** argv) {
    using clock = std::chrono::steady_clock;
    auto ms = [](auto a, auto b) {
        return (long long)std::chrono::duration_cast<std::chrono::milliseconds>(b - a).count();
    };
    bool cpu_only = argc > 7 && std::strcmp(argv[7], "cpu") == 0;

    std::vector<float> samples;
    std::string text, error;
    Transcriber transcriber;
    auto t0 = clock::now();
    bool ok = load_wav(argv[3], samples, error) && transcriber.load(argv[2], !cpu_only, error);
    auto t1 = clock::now();

    sys::Budget budget = sys::plan_transcription();
    if (argc > 6) budget.threads = std::atoi(argv[6]);  // benchmarking override
    TranscribeOptions options;
    if (argc > 4) options.language = argv[4];
    options.translate = argc > 5 && std::strcmp(argv[5], "translate") == 0;
    options.gpu = !cpu_only;
    if (argc > 8) options.prompt = whisper_prompt(argv[8]);  // developer mode, with this vocabulary
    ok = ok && transcriber.run(argv[2], samples, budget.threads, options, text, error);

    std::cerr << "load " << ms(t0, t1) << " ms, decode " << ms(t1, clock::now()) << " ms, threads "
              << budget.threads << " of " << sys::physical_cores() << " cores, load "
              << int(sys::cpu_load() * 100) << "%\n";
    if (!ok) {
        std::cerr << error << "\n";
        return 1;
    }
    std::cout << text << "\n";
    return 0;
}

// Plays a recording into the auto-stop logic in real time, then silence, and reports when it stops.
int simulate_auto_stop(char** argv) {
    std::vector<float> wav;
    std::string error;
    Transcriber transcriber;
    if (!load_wav(argv[3], wav, error) || !transcriber.load(argv[2], true, error)) {
        std::cerr << error << "\n";
        return 1;
    }
    AutoStop auto_stop(transcriber);
    auto_stop.begin(argv[2], {});
    std::vector<float> audio(kSampleRate / 2, 0.0f);  // half a second of room before speaking
    size_t next = 0;
    const size_t frame = kSampleRate / 50;
    auto start = std::chrono::steady_clock::now();
    for (int tick = 0; tick < 50 * 30; ++tick) {  // up to 30 s
        for (size_t i = 0; i < frame; ++i, ++next) audio.push_back(next < wav.size() ? wav[next] : 0.0f);
        if (auto action = auto_stop.tick(audio); action != AutoStop::Action::None) {
            double spoken = double(wav.size()) / kSampleRate + 0.5;
            std::cout << (action == AutoStop::Action::Stop ? "stopped" : "cancelled") << " " << audio.size() / double(kSampleRate) - spoken
                      << " s after the speech ended; transcript: [" << auto_stop.take_transcript().value_or("(none)") << "]\n";
            return 0;
        }
        std::this_thread::sleep_until(start + std::chrono::milliseconds(20 * (tick + 1)));
    }
    std::cout << "never stopped\n";
    return 1;
}

}  // namespace

std::optional<int> run_cli(int argc, char** argv) {
    if (is(argc, argv, "--selftest")) return run_selftest();
    if (is(argc, argv, "--capabilities")) {
        if (auto gpu = best_gpu()) proto::send("gpu\t" + gpu->name);
        return 0;
    }
    if (is(argc, argv, "--cleanup")) {
        // Text comes on stdin: argv would mangle non-ASCII characters.
        std::string raw;
        std::getline(std::cin, raw);
        // --cleanup [off|keep|casual|formal] [1|0 natural]
        Rewrite rewrite{argc < 4 || std::strcmp(argv[3], "0") != 0, argc > 2 ? argv[2] : "off"};
        if (argc > 4) {  // [developer flags: any of d (on), c (code), o (optimize)] [vocabulary]
            rewrite.developer = std::strchr(argv[4], 'd');
            rewrite.code = std::strchr(argv[4], 'c');
            rewrite.optimize = std::strchr(argv[4], 'o');
        }
        if (argc > 5) rewrite.vocabulary = argv[5];
        auto cleaned = clean_speech(raw, rewrite);
        if (!cleaned) return 1;
        proto::send(*cleaned);  // may span several lines
        return 0;
    }
    if (is(argc, argv, "--list-devices")) {
        for (const Device& device : input_devices()) proto::send("device\t" + device.name);
        return 0;
    }
    if (is(argc, argv, "--simulate-auto-stop", 3)) return simulate_auto_stop(argv);
    if (is(argc, argv, "--transcribe", 3)) return transcribe_file(argc, argv);
    return std::nullopt;
}
