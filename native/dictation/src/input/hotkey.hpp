#pragma once
#include <optional>
#include <string>

struct Hotkey {
    unsigned modifiers;  // MOD_* flags
    unsigned vk;  // 0 for a modifiers-only hotkey such as Ctrl+Shift+Alt
};

// Parses "Ctrl+Shift+D" (Ctrl/Shift/Alt/Win plus one of A-Z, 0-9, F1-F24).
// Needs a modifier unless it is an F key, so plain typing keys can never be taken over.
// Two or more modifiers alone ("Ctrl+Shift+Alt") are allowed too; a single one would fire all the time.
std::optional<Hotkey> parse_hotkey(const std::string& text);
