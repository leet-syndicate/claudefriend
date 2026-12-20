#include "audio/recorder.hpp"

#include <initguid.h>
#include <propsys.h>
#include <propkeydef.h>
#include <functiondiscoverykeys_devpkey.h>
#include <mmdeviceapi.h>

#include "core/text.hpp"

using Microsoft::WRL::ComPtr;

Recorder::~Recorder() {
    if (device_ || client_) stop();
}

bool Recorder::start(unsigned device_id, std::string& error, const std::string* exclusive_name) {
    if (exclusive_name && start_exclusive(*exclusive_name)) return true;
    WAVEFORMATEX format{};
    format.wFormatTag = WAVE_FORMAT_PCM;
    format.nChannels = 1;
    format.nSamplesPerSec = kSampleRate;
    format.wBitsPerSample = 16;
    format.nBlockAlign = 2;
    format.nAvgBytesPerSec = kSampleRate * 2;

    if (waveInOpen(&device_, device_id, &format, 0, 0, CALLBACK_NULL) != MMSYSERR_NOERROR) {
        device_ = nullptr;
        error = "Couldn't open the microphone";
        return false;
    }
    for (int i = 0; i < kBuffers; ++i) {
        storage_[i].assign(kBufferSamples, 0);
        headers_[i] = {};
        headers_[i].lpData = reinterpret_cast<LPSTR>(storage_[i].data());
        headers_[i].dwBufferLength = kBufferSamples * sizeof(short);
        waveInPrepareHeader(device_, &headers_[i], sizeof(WAVEHDR));
        waveInAddBuffer(device_, &headers_[i], sizeof(WAVEHDR));
    }
    waveInStart(device_);
    return true;
}

// Moves one finished buffer into samples_, optionally handing it back to the driver.
void Recorder::drain(WAVEHDR& header, bool requeue) {
    const short* pcm = reinterpret_cast<const short*>(header.lpData);
    for (DWORD i = 0; i < header.dwBytesRecorded / sizeof(short); ++i) samples_.push_back(pcm[i] / 32768.0f);
    if (requeue) waveInAddBuffer(device_, &header, sizeof(WAVEHDR));
}

void Recorder::poll() {
    if (client_) return poll_exclusive();
    for (WAVEHDR& header : headers_) {
        if (header.dwFlags & WHDR_DONE) drain(header, true);
    }
}

std::vector<float> Recorder::stop() {
    if (client_) {
        poll_exclusive();
        client_->Stop();
        capture_.Reset();
        client_.Reset();
        return std::move(samples_);
    }
    if (!device_) return std::move(samples_);
    waveInStop(device_);
    waveInReset(device_);  // returns every queued buffer, partially filled ones included
    for (WAVEHDR& header : headers_) {
        if (header.dwFlags & WHDR_DONE) drain(header, false);
        waveInUnprepareHeader(device_, &header, sizeof(WAVEHDR));
    }
    waveInClose(device_);
    device_ = nullptr;
    return std::move(samples_);
}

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

// The MME name is cut at 31 characters, so it only has to be a prefix of the endpoint's name.
static ComPtr<IMMDevice> find_endpoint(const std::string& name) {
    ComPtr<IMMDeviceEnumerator> enumerator;
    if (FAILED(CoCreateInstance(__uuidof(MMDeviceEnumerator), nullptr, CLSCTX_ALL, IID_PPV_ARGS(&enumerator)))) return {};
    ComPtr<IMMDevice> device;
    if (name.empty()) {
        enumerator->GetDefaultAudioEndpoint(eCapture, eConsole, &device);
        return device;
    }
    ComPtr<IMMDeviceCollection> all;
    UINT n = 0;
    if (FAILED(enumerator->EnumAudioEndpoints(eCapture, DEVICE_STATE_ACTIVE, &all)) || FAILED(all->GetCount(&n))) return {};
    for (UINT i = 0; i < n; ++i) {
        ComPtr<IMMDevice> candidate;
        ComPtr<IPropertyStore> props;
        PROPVARIANT friendly;
        PropVariantInit(&friendly);
        if (FAILED(all->Item(i, &candidate)) || FAILED(candidate->OpenPropertyStore(STGM_READ, &props))) continue;
        bool match = SUCCEEDED(props->GetValue(PKEY_Device_FriendlyName, &friendly)) && friendly.vt == VT_LPWSTR &&
                     to_utf8(friendly.pwszVal).compare(0, name.size(), name) == 0;
        PropVariantClear(&friendly);
        if (match) return candidate;
    }
    return {};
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
