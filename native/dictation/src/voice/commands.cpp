#include "voice/commands.hpp"

#include <windows.h>

#include <cwctype>
#include <set>
#include <sstream>
#include <vector>

#include "core/text.hpp"

namespace {

struct Command {
    const char* id;
    const wchar_t* phrase;  // normalized: lowercase, no punctuation, no filler words
};

// English, plus German since that is what the author speaks. Other languages work when
// Output is set to English (the speech is translated first).
const Command kCommands[] = {
    {"open_settings", L"open settings"},   {"open_settings", L"show settings"},
    {"open_settings", L"einstellungen öffnen"}, {"open_settings", L"öffne einstellungen"},
    {"close_settings", L"close settings"}, {"close_settings", L"hide settings"},
    {"close_settings", L"einstellungen schließen"}, {"close_settings", L"schließe einstellungen"},
    {"expand", L"expand"},                 {"expand", L"expand island"},
    {"expand", L"open island"},            {"expand", L"show island"},
    {"expand", L"erweitern"},
    {"collapse", L"collapse"},             {"collapse", L"collapse island"},
    {"collapse", L"close island"},         {"collapse", L"hide island"},
    {"collapse", L"einklappen"},           {"collapse", L"zuklappen"},
};

const std::set<std::wstring> kFiller = {L"the", L"please", L"hey", L"claude", L"bitte", L"die", L"den", L"mal"};

std::wstring normalize(const std::string& utf8) {
    std::wstring text = to_wide(utf8);
    if (text.empty()) return {};
    CharLowerBuffW(text.data(), (DWORD)text.size());
    for (wchar_t& c : text) {
        if (std::iswpunct(c)) c = L' ';
    }
    std::wistringstream words(text);
    std::wstring word, out;
    while (words >> word) {
        if (kFiller.count(word)) continue;
        out += (out.empty() ? L"" : L" ") + word;
    }
    return out;
}

}  // namespace

std::optional<std::string> match_command(const std::string& utf8) {
    std::wstring spoken = normalize(utf8);
    for (const Command& command : kCommands) {
        if (spoken == command.phrase) return command.id;
    }
    return std::nullopt;
}