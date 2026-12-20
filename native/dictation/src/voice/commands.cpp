#include "voice/commands.hpp"

#include <windows.h>

#include <algorithm>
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

// "open <app>" / "close <app>": the app resolves the name; the engine only splits the phrase.
std::optional<std::string> match_app_command(const std::wstring& spoken) {
    static const struct { const wchar_t* verb; const char* id; } kVerbs[] = {
        {L"open", "open_app"},   {L"launch", "open_app"}, {L"start", "open_app"}, {L"öffne", "open_app"}, {L"starte", "open_app"},
        {L"close", "close_app"}, {L"quit", "close_app"},  {L"exit", "close_app"}, {L"schließe", "close_app"}, {L"beende", "close_app"},
    };
    size_t space = spoken.find(L' ');
    if (space == std::wstring::npos) return std::nullopt;
    std::wstring name = spoken.substr(space + 1);
    // shortcut: more than 3 words is treated as a sentence being dictated, not an app name.
    if (std::count(name.begin(), name.end(), L' ') >= 3) return std::nullopt;
    for (const auto& verb : kVerbs) {
        if (spoken.compare(0, space, verb.verb) == 0) return std::string(verb.id) + "\t" + to_utf8(name);
    }
    return std::nullopt;
}

}  // namespace

std::optional<std::string> match_command(const std::string& utf8, bool apps) {
    std::wstring spoken = normalize(utf8);
    for (const Command& command : kCommands) {
        if (spoken == command.phrase) return command.id;
    }
    return apps ? match_app_command(spoken) : std::nullopt;
}