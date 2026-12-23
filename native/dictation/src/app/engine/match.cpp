#include "app/engine/match.hpp"

#include <algorithm>
#include <cwctype>
#include <vector>
#include "core/text.hpp"

std::wstring letters(const std::string& utf8) {
    std::wstring out;
    for (wchar_t c : to_wide(utf8))
        if (iswalnum(c)) out += wchar_t(towlower(c));
    return out;
}

// Does `want` appear in `heard`, allowing about half of its letters to be misheard ("cloud" for "claude")?
// Approximate substring search (Sellers): the match may start and end anywhere in `heard`.
bool sounds_like(const std::wstring& heard, const std::wstring& want, size_t tolerance_percent) {
    if (want.empty()) return false;
    size_t allowed = (want.size() * tolerance_percent + 99) / 100;
    std::vector<size_t> row(want.size() + 1);
    for (size_t i = 0; i <= want.size(); ++i) row[i] = i;
    size_t best = row[want.size()];
    for (wchar_t c : heard) {
        size_t diagonal = row[0];  // row[0] stays 0: a match may begin at any position
        for (size_t i = 1; i <= want.size(); ++i) {
            size_t above = row[i];
            row[i] = std::min({row[i - 1] + 1, above + 1, diagonal + (want[i - 1] == c ? 0 : 1)});
            diagonal = above;
        }
        best = std::min(best, row[want.size()]);
    }
    return best <= allowed;
}
