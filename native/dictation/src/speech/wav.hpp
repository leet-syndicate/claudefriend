#pragma once
#include <string>
#include <vector>

// Reads a 16 kHz mono 16-bit PCM WAV (dev/test helper for --transcribe).
bool load_wav(const std::string& path, std::vector<float>& samples, std::string& error);