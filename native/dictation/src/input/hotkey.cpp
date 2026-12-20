#include "input/hotkey.hpp"

#include <windows.h>

#include <sstream>

std::optional<Hotkey> parse_hotkey(const std::string& text) {
    if (text.empty() || text.back() == '+') return std::nullopt;  // getline would silently drop a trailing '+'
    Hotkey hotkey{0, 0};
    bool function_key = false;
    std::istringstream parts(text);
    std::string part;
    while (std::getline(parts, part, '+')) {
        if (hotkey.vk) return std::nullopt;  // nothing may follow the key
        if (part == "Ctrl") hotkey.modifiers |= MOD_CONTROL;
        else if (part == "Shift") hotkey.modifiers |= MOD_SHIFT;
        else if (part == "Alt") hotkey.modifiers |= MOD_ALT;
        else if (part == "Win") hotkey.modifiers |= MOD_WIN;
        else if (part.size() == 1 && ((part[0] >= 'A' && part[0] <= 'Z') || (part[0] >= '0' && part[0] <= '9'))) {
            hotkey.vk = (unsigned char)part[0];
        } else if (part.size() >= 2 && part.size() <= 3 && part[0] == 'F' &&
                   part.find_first_not_of("0123456789", 1) == std::string::npos) {
            int number = std::stoi(part.substr(1));
            if (number < 1 || number > 24) return std::nullopt;
            hotkey.vk = VK_F1 + number - 1;
            function_key = true;
        } else {
            return std::nullopt;
        }
    }
    if (!hotkey.vk) {  // modifiers only: at least two distinct ones
        int count = 0;
        for (unsigned flag : {MOD_CONTROL, MOD_SHIFT, MOD_ALT, MOD_WIN}) count += (hotkey.modifiers & flag) != 0;
        return count >= 2 ? std::optional<Hotkey>(hotkey) : std::nullopt;
    }
    if (!hotkey.modifiers && !function_key) return std::nullopt;
    return hotkey;
}
