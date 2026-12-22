#pragma once
#include <optional>
#include <string>

// Rewrites a raw transcript with the user's signed-in Claude Code CLI before it is typed.
// The text leaves the computer (Anthropic).
struct Rewrite {
    bool natural = false;        // natural speech understanding: keep what was meant, drop the noise
    std::string format = "off";  // AI formatting: "off", or the writing style "keep", "casual", "formal"
    // Developer mode. `developer` alone never calls Claude; `code` and `optimize` do.
    bool developer = false;
    bool code = false;      // spoken identifiers, paths, commands and symbols are written as code
    bool optimize = false;  // tidy a prompt for an AI assistant, keeping every requirement
    std::string vocabulary;  // the user's own terms, comma separated
    bool formatting() const { return format != "off"; }
    bool converts() const { return developer && code; }
    bool on() const { return natural || formatting() || (developer && (code || optimize)); }
};

// Very short phrases have nothing to rewrite and aren't worth the wait.
bool worth_cleaning(const std::string& raw, int min_words = 4);
// Primes Whisper so technical terms and the user's vocabulary are spelled right. Runs locally.
std::string whisper_prompt(const std::string& vocabulary);
// Not so much longer than the input that the model must have answered it instead.
// Line breaks (paragraphs) survive only with formatting on.
std::optional<std::string> accept_cleanup(const std::string& raw, std::string cleaned, bool formatting = false);
// nullopt: Claude Code is missing, signed out, too slow or replied nonsense - keep the raw text.
std::optional<std::string> clean_speech(const std::string& raw, const Rewrite& rewrite);
