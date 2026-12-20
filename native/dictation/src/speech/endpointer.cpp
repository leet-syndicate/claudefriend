#include "speech/endpointer.hpp"

#include <algorithm>
#include <cmath>

#include "core/audio_format.hpp"

namespace {

constexpr size_t kFrame = kSampleRate / 50;  // 20 ms
constexpr size_t kHistoryFrames = 150;       // 3 s of levels
constexpr double kQuietPercentile = 0.15;    // the room noise is the quiet end of the history
constexpr double kMaxFloor = 0.05;           // even a very loud room must leave room for speech
constexpr double kMinThreshold = 0.004;      // and a silent digital input must not count hiss as speech
constexpr double kSpeechOverFloor = 3.0;
constexpr double kFloorRisePerFrame = 1.003;  // the floor rises slowly, so long speech can't lift it

double rms(const std::vector<float>& audio, size_t at) {
    double sum = 0;
    for (size_t i = at; i < at + kFrame; ++i) sum += double(audio[i]) * audio[i];
    return std::sqrt(sum / kFrame);
}

}  // namespace

double Endpointer::threshold() const { return std::max(kMinThreshold, floor_ * kSpeechOverFloor); }

void Endpointer::update(const std::vector<float>& audio) {
    while (examined_ + kFrame <= audio.size()) {
        level_ = rms(audio, examined_);
        examined_ += kFrame;

        recent_.push_back((float)level_);
        if (recent_.size() > kHistoryFrames) recent_.pop_front();
        std::vector<float> sorted(recent_.begin(), recent_.end());
        auto quiet = sorted.begin() + size_t(double(sorted.size() - 1) * kQuietPercentile);
        std::nth_element(sorted.begin(), quiet, sorted.end());
        double target = std::min<double>(*quiet, kMaxFloor);
        floor_ = recent_.size() == 1 ? target : (target < floor_ ? target : std::min(target, floor_ * kFloorRisePerFrame + 1e-5));

        if (level_ > threshold()) {
            heard_speech_ = true;
            ++speech_frames_;
            last_speech_end_ = examined_;
        }
    }
}

double Endpointer::speech_seconds() const { return double(speech_frames_ * kFrame) / kSampleRate; }

double Endpointer::silence_seconds() const { return double(examined_ - last_speech_end_) / kSampleRate; }
