#include "speech/transcriber.hpp"

#include <algorithm>
#include <cmath>
#include "core/audio_format.hpp"
#include "whisper.h"

namespace {

std::string trim(const std::string& s) {
    size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n");
    return a == std::string::npos ? std::string() : s.substr(a, b - a + 1);
}

}  // namespace

bool Transcriber::decode(const std::vector<float>& samples, int threads, const TranscribeOptions& options,
                         std::string& text, std::string& error) {
    whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    params.language = options.language.c_str();  // "auto" detects it; the model is multilingual
    params.translate = options.translate;
    params.n_threads = threads;
    if (!options.prompt.empty()) params.initial_prompt = options.prompt.c_str();
    params.print_progress = params.print_realtime = params.print_timestamps = params.print_special = false;
    params.no_context = true;
    params.no_timestamps = false;   // without timestamps Whisper can stop early and drop the last sentence
    params.temperature_inc = 0.0f;  // no slow re-decoding at higher temperatures
    params.greedy.best_of = 1;

    // Whisper rejects audio under one second; pad with silence.
    std::vector<float> audio = samples;
    audio.resize(std::max<size_t>(audio.size(), kSampleRate * 11 / 10), 0.0f);

    // The encoder normally processes a full 30 s window. Shrinking it to the clip length (plus margin)
    // is the biggest speed-up for short dictation. 512 (~10 s) is the floor to protect accuracy.
    double seconds = double(audio.size()) / kSampleRate;
    params.audio_ctx = std::clamp((int)std::ceil(seconds * 50.0) + 150, 512, 1500);

    if (whisper_full(context_, params, audio.data(), (int)audio.size()) != 0) {
        error = "Transcription failed";
        return false;
    }
    text.clear();
    for (int i = 0; i < whisper_full_n_segments(context_); ++i) text += whisper_full_get_segment_text(context_, i);
    text = trim(text);
    return true;
}
