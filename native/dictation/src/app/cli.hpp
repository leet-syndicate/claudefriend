#pragma once
#include <optional>

// Utility modes that run instead of the engine: --selftest, --capabilities, --list-devices, --cleanup [off|keep|casual|formal] [natural 1|0] [dco] [vocabulary] (text on stdin) and
// --transcribe <model> <wav> [language|auto] [translate|-] [threads] [cpu] (dev check, no microphone).
// Returns the exit code if one of them ran, nothing if the engine should start.
std::optional<int> run_cli(int argc, char** argv);
