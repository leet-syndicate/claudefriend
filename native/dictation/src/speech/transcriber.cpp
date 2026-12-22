#include "speech/transcriber.hpp"

#include <algorithm>
#include <cmath>

#include "speech/gpu.hpp"
#include "core/audio_format.hpp"
#include "core/system.hpp"
#include "whisper.h"

namespace {

void quiet_log(ggml_log_level, const char*, void*) {}

bool is_silence(const std::vector<float>& samples) {
    float peak = 0;
    for (float s : samples) peak = std::max(peak, std::fabs(s));
    return peak < 0.01f;  // Whisper invents words ("Thank you.") on silence
}

std::string trim(const std::string& s) {
    size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n");
    return a == std::string::npos ? std::string() : s.substr(a, b - a + 1);
}

}  // namespace

Transcriber::~Transcriber() {
    if (context_) whisper_free(context_);
}

bool Transcriber::load(const std::string& model_path, bool gpu, std::string& error) {
    gpu = gpu && !gpu_broken_;
    if (context_ && loaded_path_ == model_path && loaded_gpu_ == gpu) return true;
    if (context_) whisper_free(context_);
    whisper_log_set(quiet_log, nullptr);

    auto init = [&](bool use_gpu) {
        whisper_context_params params = whisper_context_default_params();
        params.use_gpu = use_gpu;
        if (auto device = use_gpu ? best_gpu() : std::nullopt) params.gpu_device = device->index;
        return whisper_init_from_file_with_params(model_path.c_str(), params);
    };
    context_ = init(gpu);
    if (!context_ && gpu) context_ = init(false);  // a broken GPU driver must not break dictation
    loaded_path_ = model_path;
    loaded_gpu_ = gpu;
    if (!context_) {
        error = "Couldn't load the speech model";
        return false;
    }
    // The first inference allocates buffers; pay that now, on silence, not on the user's first sentence.
    std::string ignored;
    decode(std::vector<float>(kSampleRate, 0.0f), sys::physical_cores(), {}, ignored, error);
    return true;
}
bool Transcriber::run(const std::string& model_path, const std::vector<float>& samples, int threads,
                      const TranscribeOptions& options, std::string& text, std::string& error) {
    text.clear();
    if (is_silence(samples)) return true;
    bool use_gpu = options.gpu && !gpu_broken_;
    if (!load(model_path, use_gpu, error) || !decode(samples, threads, options, text, error)) return false;
    if (!use_gpu || !text.empty()) return true;

    // Sound but no words from the GPU: some GPU/driver combinations return nothing. If the CPU
    // hears words, stop using the GPU rather than silently dropping every dictation.
    std::string cpu_text;
    if (!load(model_path, false, error) || !decode(samples, threads, options, cpu_text, error)) return false;
    if (!cpu_text.empty()) gpu_broken_ = true;
    text = cpu_text;
    return true;
}

bool Transcriber::decode(const std::vector<float>& samples, int threads, const TranscribeOptions& options,
                         std::string& text, std::string& error) {
    whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    params.language = options.language.c_str();  // "auto" detects it; the model is multilingual
    params.translate = options.translate;
    params.n_threads = threads;
    if (!options.prompt.empty()) params.initial_prompt = options.prompt.c_str();
    params.print_progress = params.print_realtime = params.print_timestamps = params.print_special = false;
    params.no_context = true;
    params.no_timestamps = true;    // we only want the text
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