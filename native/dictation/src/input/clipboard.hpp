#pragma once
#include <string>

std::wstring clipboard_text();  // empty if it holds no text
bool set_clipboard_text(const std::wstring& text);
