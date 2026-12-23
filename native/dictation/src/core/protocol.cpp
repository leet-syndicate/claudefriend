#include "core/protocol.hpp"

#include <algorithm>
#include <cstdio>
#include <mutex>

namespace proto {

void send(const std::string& line) {
    static std::mutex lock;
    std::lock_guard guard(lock);
    std::fwrite(line.data(), 1, line.size(), stdout);
    std::fputc('\n', stdout);
    std::fflush(stdout);
}

void state(const char* name) { send(std::string("state\t") + name); }

void error(const std::string& message) {
    std::string clean = message;
    std::replace_if(clean.begin(), clean.end(), [](char c) { return c == '\n' || c == '\r' || c == '\t'; }, ' ');
    send("error\t" + clean);
}

void command(const std::string& id) { send("command\t" + id); }

void rewrite(const std::string& transcript) {
    std::string clean = transcript;
    std::replace_if(clean.begin(), clean.end(), [](char c) { return c == '\n' || c == '\r' || c == '\t'; }, ' ');
    send("rewrite\t" + clean);
}

}  // namespace proto