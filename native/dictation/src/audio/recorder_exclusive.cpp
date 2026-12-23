// Exclusive (WASAPI) capture: holds the microphone so other apps hear silence.
#include "audio/recorder.hpp"

#include <mmdeviceapi.h>

#include "audio/endpoint.hpp"

using Microsoft::WRL::ComPtr;

void Recorder::push(float sample) {
    sum_ += sample;
    ++count_;
    if (++phase_ >= step_) {
        samples_.push_back(static_cast<float>(sum_ / count_));  // averaging doubles as a cheap low-pass
        phase_ -= step_;
        sum_ = 0;
        count_ = 0;
    }
}

bool Recorder::start_exclusive(const std::string& name) {
    CoInitializeEx(nullptr, COINIT_MULTITHREADED);  // fine if the thread already has COM
    ComPtr<IMMDevice> device = find_endpoint(name);
    if (!device) return false;

    auto activate = [&](ComPtr<IAudioClient>& client) {
        client.Reset();
        return SUCCEEDED(device->Activate(__uuidof(IAudioClient), CLSCTX_ALL, nullptr, reinterpret_cast<void**>(client.GetAddressOf())));
    };
    // Exclusive mode takes only formats the hardware itself supports, so try common ones and resample.
    const std::pair<DWORD, WORD> candidates[] = {{16000, 1}, {48000, 1}, {44100, 1}, {48000, 2}, {44100, 2}};
    for (auto [rate, channels] : candidates) {
        ComPtr<IAudioClient> client;
        if (!activate(client)) return false;
        WAVEFORMATEX format{};
        format.wFormatTag = WAVE_FORMAT_PCM;
        format.nChannels = channels;
        format.nSamplesPerSec = rate;
        format.wBitsPerSample = 16;
        format.nBlockAlign = channels * 2;
        format.nAvgBytesPerSec = rate * format.nBlockAlign;
        if (client->IsFormatSupported(AUDCLNT_SHAREMODE_EXCLUSIVE, &format, nullptr) != S_OK) continue;

        REFERENCE_TIME buffer = 5'000'000;  // 500 ms of headroom, like the waveIn path
        HRESULT hr = client->Initialize(AUDCLNT_SHAREMODE_EXCLUSIVE, 0, buffer, 0, &format, nullptr);
        if (hr == AUDCLNT_E_BUFFER_SIZE_NOT_ALIGNED) {  // the client now knows the aligned size; retry once on a fresh one
            UINT32 frames = 0;
            client->GetBufferSize(&frames);
            if (!activate(client)) return false;
            buffer = static_cast<REFERENCE_TIME>(10'000'000.0 * frames / rate + 0.5);
            hr = client->Initialize(AUDCLNT_SHAREMODE_EXCLUSIVE, 0, buffer, buffer, &format, nullptr);
        }
        ComPtr<IAudioCaptureClient> capture;
        // Failing here (e.g. exclusive mode is switched off for this device) falls back to the shared path.
        if (FAILED(hr) || FAILED(client->GetService(IID_PPV_ARGS(&capture))) || FAILED(client->Start())) return false;

        client_ = std::move(client);
        capture_ = std::move(capture);
        channels_ = channels;
        step_ = static_cast<double>(rate) / kSampleRate;
        phase_ = sum_ = 0;
        count_ = 0;
        return true;
    }
    return false;
}

void Recorder::poll_exclusive() {
    UINT32 frames = 0;
    while (SUCCEEDED(capture_->GetNextPacketSize(&frames)) && frames > 0) {
        BYTE* data = nullptr;
        DWORD flags = 0;
        if (FAILED(capture_->GetBuffer(&data, &frames, &flags, nullptr, nullptr))) return;
        const short* pcm = reinterpret_cast<const short*>(data);
        const bool silent = flags & AUDCLNT_BUFFERFLAGS_SILENT;
        for (UINT32 i = 0; i < frames; ++i) {
            float mixed = 0;
            for (WORD c = 0; c < channels_; ++c) mixed += silent ? 0.0f : pcm[i * channels_ + c] / 32768.0f;
            push(mixed / channels_);
        }
        capture_->ReleaseBuffer(frames);
    }
}
