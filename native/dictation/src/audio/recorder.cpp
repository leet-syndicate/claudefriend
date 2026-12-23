#include "audio/recorder.hpp"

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
