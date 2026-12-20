#include "speech/utterance.hpp"

#include <windows.h>

#include <algorithm>
#include <cwctype>
#include <set>
#include <sstream>

#include "core/text.hpp"

namespace {

// Words a sentence practically never ends on (English and German).
const std::set<std::wstring> kDangling = {
    L"and", L"but", L"or", L"because", L"um", L"uh", L"the", L"a", L"an", L"with", L"if", L"when", L"which",
    L"und", L"aber", L"oder", L"weil", L"dass", L"ähm", L"äh", L"wenn", L"mit",
};

bool is_closing(wchar_t c) { return std::wcschr(L"\"'”’)]}»", c) != nullptr || std::iswspace(c); }

std::wstring last_word(const std::wstring& text) {
    std::wstring word;
    std::wistringstream words(text);
    for (std::wstring w; words >> w;) word = w;
    while (!word.empty() && std::iswpunct(word.back())) word.pop_back();
    CharLowerBuffW(word.data(), (DWORD)word.size());
    return word;
}

}  // namespace

bool looks_finished(const std::string& transcript) {
    std::wstring text = to_wide(transcript);
    while (!text.empty() && is_closing(text.back())) text.pop_back();
    if (text.empty()) return true;

    if (text.size() >= 3 && text.compare(text.size() - 3, 3, L"...") == 0) return false;
    wchar_t last = text.back();
    if (last == L'…' || std::wcschr(L",;:-–—、", last)) return false;
    if (!std::wcschr(L".!?。！？", last)) {
        // No closing punctuation: cut off mid-sentence, unless it is a short phrase (a voice command), which Whisper rarely punctuates.
        size_t words = std::count(text.begin(), text.end(), L' ') + 1;
        return words <= 4 && !kDangling.count(last_word(text));
    }
    return !kDangling.count(last_word(text));
}
