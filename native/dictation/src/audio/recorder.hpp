#pragma once
#include <windows.h>

#include <mmsystem.h>
#include <audioclient.h>
#include <wrl/client.h>

#include <array>
#include <string>
#include <vector>

#include "core/audio_format.hpp"


// Captures 16 kHz mono from a microphone. Call poll() regularly while recording.
class Recorder {
public:
    ~Recorder();
    // exclusive_name non-null: first try to hold the microphone exclusively (so other apps, e.g. a
    // voice chat, get silence meanwhile); "" = default device. Falls back to the shared path.
    bool start(unsigned device_id, std::string& error, const std::string* exclusive_name = nullptr);
    void poll();
    const std::vector<float>& samples() const { return samples_; }  // captured so far
    // Forgets the first `count` samples, already transcribed by a long recording.
    void discard(size_t count) { samples_.erase(samples_.begin(), samples_.begin() + count); }
    std::vector<float> stop();  // stops the microphone and returns everything captured

private:
    static constexpr int kBuffers = 12;  // 1.2 s of headroom if the UI thread is ever busy
    static constexpr int kBufferSamples = kSampleRate / 10;  // 100 ms each

    void drain(WAVEHDR& header, bool requeue);
    bool start_exclusive(const std::string& name);
    void poll_exclusive();
    void push(float sample);  // one mono sample at the device rate, resampled down to kSampleRate

    HWAVEIN device_ = nullptr;
    std::array<WAVEHDR, kBuffers> headers_{};
    std::array<std::vector<short>, kBuffers> storage_;
    std::vector<float> samples_;

    // Exclusive (WASAPI) path; client_ is null when the shared waveIn path is in use.
    Microsoft::WRL::ComPtr<IAudioClient> client_;
    Microsoft::WRL::ComPtr<IAudioCaptureClient> capture_;
    WORD channels_ = 1;
    double step_ = 1;  // device samples per output sample
    double phase_ = 0, sum_ = 0;
    int count_ = 0;
};