#pragma once
#include <cstddef>
#include <deque>
#include <vector>

// Watches a growing recording and tells how long it has been quiet since the last speech.
// The speech threshold follows the room: a few times the quietest level of the last seconds, so
// quiet microphones and noisy rooms both work without settings.
// shortcut: energy-based detection, not a trained voice detector; swap in Silero VAD if constant
// loud noise (a fan, music) still causes late stops.
class Endpointer {
public:
    void update(const std::vector<float>& audio);  // call as the recording grows
    void discard(size_t count) {  // the recording dropped its first `count` samples
        examined_ -= count < examined_ ? count : examined_;
        last_speech_end_ -= count < last_speech_end_ ? count : last_speech_end_;
    }
    bool heard_speech() const { return heard_speech_; }
    double speech_seconds() const;   // total loud time, so a click or cough can be told from a word
    double silence_seconds() const;  // since the last speech (since the start if none yet)
    double level() const { return level_; }
    double threshold() const;

private:
    size_t examined_ = 0, last_speech_end_ = 0, speech_frames_ = 0;
    std::deque<float> recent_;  // frame levels of the last few seconds
    double floor_ = 0.0, level_ = 0.0;
    bool heard_speech_ = false;
};
