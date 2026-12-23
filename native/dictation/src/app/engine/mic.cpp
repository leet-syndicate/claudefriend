#include "app/engine.hpp"
#include "core/protocol.hpp"

namespace {

constexpr auto kMicStall = std::chrono::seconds(3);  // no new audio for this long: the device is dead

}  // namespace

bool Engine::mic_stalled(const Recorder& recorder) {
    auto now = std::chrono::steady_clock::now();
    const std::vector<float>& audio = recorder.samples();
    if (audio.size() != mic_samples_) {
        if (audio.size() > mic_samples_ && silence_.feed(audio.data() + mic_samples_, audio.data() + audio.size()))
            proto::send(silence_.silent ? "mic\tsilent" : "mic\tok");
        mic_samples_ = audio.size();
        mic_heard_ = now;
    }
    bool stalled = now - mic_heard_ > kMicStall;
    if (stalled && silence_.lost()) proto::send("mic\tsilent");
    return stalled;
}

// The microphone may have been changed: forget what was heard, it is detected again within seconds.
void Engine::reset_silence() {
    if (silence_.silent) proto::send("mic\tok");
    silence_ = {};
}
