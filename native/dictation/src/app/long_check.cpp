// Plays a long recording into LongTake much faster than real time: --simulate-long <model> <wav> [language]
#include <chrono>
#include <iostream>
#include <thread>

#include "app/dev_checks.hpp"
#include "app/long_take.hpp"
#include "core/audio_format.hpp"
#include "speech/wav.hpp"

int simulate_long(int argc, char** argv) {
    std::vector<float> wav, audio;
    std::string error;
    Transcriber transcriber;
    if (!load_wav(argv[3], wav, error) || !transcriber.load(argv[2], true, error)) {
        std::cerr << error << "\n";
        return 1;
    }
    LongTake take(transcriber);
    TranscribeOptions options;
    if (argc > 4) options.language = argv[4];
    take.begin(argv[2], options);
    const size_t step = kSampleRate / 10;
    size_t done = 0, most = 0;
    for (size_t at = 0; at < wav.size(); at += step) {
        audio.insert(audio.end(), wav.begin() + at, wav.begin() + std::min(wav.size(), at + step));
        most = std::max(most, audio.size());
        size_t cut = take.tick(audio);
        audio.erase(audio.begin(), audio.begin() + cut);
        done += cut;
        std::this_thread::sleep_for(std::chrono::milliseconds(2));
    }
    auto before = std::chrono::steady_clock::now();
    std::string text = take.finish(audio, std::nullopt, [] {}, error);
    auto took = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - before).count();
    std::cerr << "audio " << wav.size() / kSampleRate << " s, transcribed while recording " << done / kSampleRate
              << " s, most audio held " << most / kSampleRate << " s, finishing took " << took << " ms" << (error.empty() ? "" : ", error: " + error) << "\n";
    std::cout << text << "\n";
    return 0;
}
