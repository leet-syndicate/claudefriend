#include "app/long_take.hpp"

#include <algorithm>
#include <cmath>

#include "core/audio_format.hpp"
#include "core/log.hpp"
#include "core/system.hpp"

namespace {

constexpr size_t kPieceMax = kSampleRate * 28;  // Whisper hears 30 s at once
constexpr size_t kPieceMin = kSampleRate * 22;  // late cuts: more context, better accuracy
constexpr size_t kPause = kSampleRate / 5;  // 200 ms
constexpr size_t kContext = 200;  // characters of the previous text

}  // namespace

size_t quiet_cut(const std::vector<float>& audio, size_t from, size_t to) {
    size_t best = to;
    double quietest = 1e30;
    for (size_t at = from; at + kPause <= to; at += kPause / 4) {
        double energy = 0;
        for (size_t i = at; i < at + kPause; ++i) energy += std::fabs(audio[i]);
        if (energy <= quietest) quietest = energy, best = at + kPause / 2;  // equally quiet: the later one
    }
    return best;
}

void LongTake::begin(const std::string& model, const TranscribeOptions& options) {
    reset();
    model_ = model;
    options_ = options;
}

void LongTake::reset() {
    if (pending_.valid()) pending_.wait();
    pending_ = {}, text_.clear();
    error_.clear();
    started_ = false;
}

TranscribeOptions LongTake::next_options() const {
    TranscribeOptions options = options_;
    size_t from = text_.size() > kContext ? text_.find(' ', text_.size() - kContext) : 0;  // whole words only
    if (from != std::string::npos && !text_.empty()) options.prompt += " " + text_.substr(from);
    return options;
}

LongTake::Piece LongTake::transcribe(const std::vector<float>& samples, const TranscribeOptions& options) const {
    Piece piece;
    transcriber_.run(model_, samples, sys::plan_transcription().threads, options, piece.text, piece.error);
    return piece;
}

void LongTake::add(const Piece& piece) {
    if (!piece.error.empty() && piece.text.empty()) error_ = piece.error;
    if (piece.text.empty()) return;
    if (!text_.empty()) text_ += ' ';
    text_ += piece.text;
}

void LongTake::collect() {
    if (pending_.valid()) add(pending_.get());
}

size_t LongTake::tick(const std::vector<float>& audio) {
    if (pending_.valid()) {
        if (pending_.wait_for(std::chrono::seconds(0)) != std::future_status::ready) return 0;
        collect();
    }
    if (audio.size() < kPieceMax) return 0;
    size_t cut = quiet_cut(audio, kPieceMin, kPieceMax);
    std::vector<float> piece(audio.begin(), audio.begin() + cut);
    started_ = true;
    log_line("long take: transcribing " + std::to_string(cut / kSampleRate) + " more seconds");
    pending_ = std::async(std::launch::async, [this, piece = std::move(piece), options = next_options()] { return transcribe(piece, options); });
    return cut;
}

std::string LongTake::finish(const std::vector<float>& audio, const std::optional<std::string>& tail,
                             const std::function<void()>& between, std::string& error) {
    between();
    collect();
    // A slow computer may still be behind: work through what is left, piece by piece.
    size_t at = 0;
    while (!tail && audio.size() - at > kPieceMax) {
        between();
        size_t cut = quiet_cut(audio, at + kPieceMin, at + kPieceMax);
        add(transcribe({audio.begin() + at, audio.begin() + cut}, next_options()));
        at = cut;
    }
    between();
    add(tail ? Piece{*tail, {}} : transcribe({audio.begin() + at, audio.end()}, next_options()));
    error = error_;
    std::string all = std::move(text_);
    reset();
    return all;
}
