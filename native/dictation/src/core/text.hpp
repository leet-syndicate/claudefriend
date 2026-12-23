#pragma once
#include <string>

// The wire protocol is UTF-8; Windows APIs want UTF-16.
std::string to_utf8(const std::wstring& wide);
std::wstring to_wide(const std::string& utf8);
// Line breaks become single spaces.
std::wstring single_line(const std::wstring& text);
// Reverses the protocol's "\\" and "\n" escapes.
std::string unescape(const std::string& line);
