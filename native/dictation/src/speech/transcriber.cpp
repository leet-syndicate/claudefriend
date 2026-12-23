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

}  // namespace

Transcriber::~Transcriber() {
    if (context_) whisper_free(context_);
}

bool Transcriber::load(const std::string& model_path, bool gpu, std::string& error) {
    std::lock_guard guard(lock_);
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
    std::lock_guard guard(lock_);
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
