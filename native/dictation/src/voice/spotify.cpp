#include "voice/spotify.hpp"

#include "core/text.hpp"

namespace {

struct Phrase {
    const char* action;
    const wchar_t* phrase;
};

const Phrase kControls[] = {
    {"pause", L"pause spotify"},     {"pause", L"pause music"},       {"pause", L"pause song"},
    {"pause", L"pause this song"},   {"pause", L"stop spotify"},      {"pause", L"stop music"},
    {"resume", L"play spotify"},     {"resume", L"play music"},       {"resume", L"play this song"},
    {"resume", L"resume spotify"},   {"resume", L"resume music"},     {"resume", L"continue spotify"},
    {"resume", L"continue music"},   {"resume", L"unpause spotify"},   {"resume", L"unpause music"},
    {"resume", L"unpause song"},     {"resume", L"unpause this song"}, {"resume", L"un pause spotify"},
    {"resume", L"un pause music"},   {"resume", L"on pause spotify"},  {"resume", L"on pause music"},
    {"resume", L"resume song"},      {"resume", L"continue song"},     {"resume", L"start music"},
    {"next", L"next song"},          {"next", L"skip song"},
    {"next", L"skip this song"},     {"next", L"next track"},         {"previous", L"previous song"},
    {"previous", L"previous track"}, {"previous", L"last song"},
};

std::string command(const char* action, const std::wstring& query = L"") {
    return std::string("spotify\t") + action + "\t" + to_utf8(query);
}

}  // namespace

std::optional<std::string> match_spotify(const std::wstring& spoken) {
    for (const Phrase& p : kControls) {
        if (spoken == p.phrase) return command(p.action);
    }
    if (!spoken.starts_with(L"play ")) return std::nullopt;
    std::wstring rest = spoken.substr(5);
    if (rest.starts_with(L"my ")) rest.erase(0, 3);
    if (rest.ends_with(L" on spotify")) rest.erase(rest.size() - 11);
    if (rest.starts_with(L"playlist ")) return command("playlist", rest.substr(9));
    if (rest.ends_with(L" playlist")) return command("playlist", rest.substr(0, rest.size() - 9));
    if (rest.starts_with(L"song ")) return command("song", rest.substr(5));
    // Without "song" or "playlist", only "on spotify" says it is about music.
    if (spoken.ends_with(L" on spotify")) return command("song", rest);
    return std::nullopt;
}
