#pragma once
#include <optional>
#include <string>

// If the WHOLE utterance is a voice command, returns its id (e.g. "open_settings").
// `apps` also allows "open <app>" / "close <app>" (open_app<TAB>name).
// Whole-phrase only, so dictating a sentence that contains these words never triggers anything.
std::optional<std::string> match_command(const std::string& utf8, bool apps = false, bool spotify = false);