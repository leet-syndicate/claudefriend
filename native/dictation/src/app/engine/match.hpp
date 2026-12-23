#pragma once
#include <string>

// Lowercase letters and digits only.
std::wstring letters(const std::string& utf8);
// Does `want` appear in `heard` with at most `tolerance_percent` of its letters misheard?
bool sounds_like(const std::wstring& heard, const std::wstring& want, size_t tolerance_percent);
