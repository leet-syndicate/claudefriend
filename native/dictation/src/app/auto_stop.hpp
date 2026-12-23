#pragma once
#include <future>
#include <optional>
#include <string>
#include <vector>

#include "speech/endpointer.hpp"
#include "speech/transcriber.hpp"

// Decides when a toggle-mode recording should end by itself. After a short pause it has the local
// model transcribe what was said so far and checks whether that reads as finished; if it sounds
// unfinished (you are probably thinking) it keeps waiting, up to a limit.
class AutoStop {
public:
    enum class Action { None, Stop, Cancel };

    explicit AutoStop(Transcriber& transcriber) : transcriber_(transcriber) {}

    void begin(const std::string& model, const TranscribeOptions& options, bool quick = false, double scale = 1.0);  // quick: buzzword sessions, shorter waits
    Action tick(const std::vector<float>& audio);
    void discard(size_t count) {  // the recording dropped its first `count` samples
        endpointer_.discard(count);
        ++generation_;  // a running check heard audio that is gone
        checked_ = false;
        transcript_.reset();
    }
    // The transcript the decision was based on, if nothing was said after it (saves a second decode).
    std::optional<std::string> take_transcript();
    void wait();  // blocks until a running check is done; call before using the transcriber elsewhere

private:
    struct Check {
        std::string text;
        bool ok = false;
        int generation = 0;
    };

    void start_check(const std::vector<float>& audio);

    Transcriber& transcriber_;
    Endpointer endpointer_;
    std::string model_;
    TranscribeOptions options_;
    std::future<Check> pending_;
    std::optional<std::string> transcript_;  // result of the latest check for the current pause
    bool checked_ = false;                   // a check was started for the current pause
    int generation_ = 0;                     // bumps each time speech resumes
    bool decided_ = false;
    bool quick_ = false;
    double scale_ = 1.0;  // the user's auto-stop speed: multiplies every wait
    size_t last_log_ = 0;
};
