#pragma once
#include <string>

// Does this transcript read like a finished thought? Whisper punctuates what it hears, so a
// full stop is a good sign, while a trailing comma, "...", or a dangling "and" / "um" / "und"
// means the speaker most likely paused to think. Empty text counts as finished (nothing to wait for).
bool looks_finished(const std::string& transcript);
