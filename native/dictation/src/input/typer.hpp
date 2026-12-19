#pragma once
#include <string>

// Types UTF-8 text into the focused window (Unicode key events, no clipboard).
bool type_text(const std::string& utf8);
// Waits (briefly) until Ctrl/Shift/Alt are up: typing while they're held would trigger shortcuts.
void wait_for_modifiers_released();
