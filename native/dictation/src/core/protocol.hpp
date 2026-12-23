#pragma once
#include <string>

// Line protocol on stdout, tab-separated, UTF-8:
//   state<TAB>listening|transcribing|idle     error<TAB>message
//   command<TAB>open_settings|close_settings|expand|collapse|open_app<TAB>name|close_app<TAB>name
//   rewrite<TAB>transcript (answered by type<TAB>text, newlines as \n)
//   ack<TAB>enable<TAB>ok|error<TAB>message   device<TAB>name  (--list-devices)
namespace proto {
void send(const std::string& line);  // thread-safe
void state(const char* name);
void error(const std::string& message);
void command(const std::string& id);  // a recognized voice command; the app runs it
void rewrite(const std::string& transcript);  // ask the app to edit it
}  // namespace proto