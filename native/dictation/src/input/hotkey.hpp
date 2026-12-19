#pragma once
#include <optional>
#include <string>

struct Hotkey {
    unsigned modifiers;  // MOD_* flags
    unsigned vk;
};

// Parses "Ctrl+Shift+D" (Ctrl/Shift/Alt/Win plus one of A-Z, 0-9, F1-F24).
// Needs a modifier unless it is an F key, so plain typing keys can never be taken over.
std::optional<Hotkey> parse_hotkey(const std::string& text);
