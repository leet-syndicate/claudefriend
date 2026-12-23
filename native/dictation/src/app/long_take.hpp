#pragma once
#include <functional>
#include <future>
#include <optional>
#include <string>
#include <vector>

#include "speech/transcriber.hpp"

// The quietest moment in [from, to): where a long recording can be cut without splitting a word.
size_t quiet_cut(const std::vector<float>& audio, size_t from, size_t to);

// Transcribes a long recording piece by piece while it is still being spoken. There is no length
// limit: audio that has been transcribed is dropped, so hours cost no more memory than a minute,
// and stopping after them takes no longer than after thirty seconds.
class LongTake {
public:
    explicit LongTake(Transcriber& transcriber) : transcriber_(transcriber) {}

    void begin(const std::string& model, const TranscribeOptions& options);
    // Call while recording. Returns how many samples at the front of `audio` it has taken over:
    // the caller drops them.
    size_t tick(const std::vector<float>& audio);
    bool started() const { return started_; }  // false: short enough to do in one go
    // Everything said. `tail`: the transcript of `audio` if one exists already.
    // `between` runs between pieces, so a backlog doesn't look like a hung engine.
    std::string finish(const std::vector<float>& audio, const std::optional<std::string>& tail,
                       const std::function<void()>& between, std::string& error);
    void reset();

private:
    struct Piece {
        std::string text, error;
    };

    // The settings for the next piece: Whisper is told what was just said, as within one long run.
    TranscribeOptions next_options() const;
    Piece transcribe(const std::vector<float>& samples, const TranscribeOptions& options) const;
    void collect();  // waits for the running piece and keeps its text
    void add(const Piece& piece);

    Transcriber& transcriber_;
    std::string model_, text_, error_;
    TranscribeOptions options_;
    bool started_ = false;
    std::future<Piece> pending_;
};
