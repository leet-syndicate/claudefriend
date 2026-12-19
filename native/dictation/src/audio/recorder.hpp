#pragma once
#include <windows.h>

#include <mmsystem.h>

#include <array>
#include <string>
#include <vector>

#include "core/audio_format.hpp"


// Captures 16 kHz mono from a microphone. Call poll() regularly while recording.
class Recorder {
public:
    ~Recorder();
    bool start(unsigned device_id, std::string& error);
    void poll();
    const std::vector<float>& samples() const { return samples_; }  // captured so far
    std::vector<float> stop();  // stops the microphone and returns everything captured

private:
    static constexpr int kBuffers = 12;  // 1.2 s of headroom if the UI thread is ever busy
    static constexpr int kBufferSamples = kSampleRate / 10;  // 100 ms each

    void drain(WAVEHDR& header, bool requeue);

    HWAVEIN device_ = nullptr;
    std::array<WAVEHDR, kBuffers> headers_{};
    std::array<std::vector<short>, kBuffers> storage_;
    std::vector<float> samples_;
};