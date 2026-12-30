#pragma once
#include <optional>
#include <string>

// `spoken` is normalized (lowercase, no punctuation). Returns spotify<TAB>action<TAB>query.
std::optional<std::string> match_spotify(const std::wstring& spoken);
