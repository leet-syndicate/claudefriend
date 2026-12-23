#pragma once
#include <functional>

using Check = std::function<void(bool, const char*)>;
void test_commands_and_hotkeys(const Check& check);

// `--selftest`: checks the pure logic (voice commands, hotkey parsing). Returns the failure count.
int run_selftest();
