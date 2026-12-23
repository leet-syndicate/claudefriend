#pragma once
#include <mutex>
#include <string>
#include <vector>

struct whisper_context;

struct TranscribeOptions {
    std::string language = "auto";  // spoken language: "auto" or a code such as "de"
    bool translate = false;           // translate the speech to English
    bool gpu = true;                  // use the GPU when this build has one
    std::string prompt;               // vocabulary hint; empty = none
};

// Local Whisper. The model loads on first use and stays loaded.
class Transcriber {
public:
    ~Transcriber();
    // Loads the model now (idempotent) and warms it up, so the first dictation isn't slow.
    bool load(const std::string& model_path, bool gpu, std::string& error);
    // `samples`: 16 kHz mono floats. Empty text means silence. `threads` comes from sys::plan_transcription.
    bool run(const std::string& model_path, const std::vector<float>& samples, int threads, const TranscribeOptions& options,
             std::string& text, std::string& error);

private:
    bool decode(const std::vector<float>& samples, int threads, const TranscribeOptions& options, std::string& text,
                std::string& error);

    std::recursive_mutex lock_;  // one caller at a time: pause checks and long-recording pieces overlap
    whisper_context* context_ = nullptr;
    std::string loaded_path_;
    bool loaded_gpu_ = true;
    bool gpu_broken_ = false;  // the GPU produced nothing where the CPU heard words
};