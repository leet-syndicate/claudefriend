#pragma once
#include <string>

// The wire protocol is UTF-8; Windows APIs want UTF-16.
std::string to_utf8(const std::wstring& wide);
std::wstring to_wide(const std::string& utf8);