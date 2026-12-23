#include <windows.h>

#include "app/selftest.hpp"
#include "input/hotkey.hpp"
#include "input/modifier_hook.hpp"
#include "voice/commands.hpp"

void test_commands_and_hotkeys(const Check& check) {
    check(match_command("Open settings.") == "open_settings", "command: Open settings.");
    check(match_command("Open the settings, please!") == "open_settings", "command ignores filler words");
    check(match_command("Einstellungen öffnen.") == "open_settings", "command: German");
    check(match_command("Close island") == "collapse", "command: Close island");
    check(!match_command("I want to open settings in my app"), "sentence containing a command is not a command");

    auto combo = parse_hotkey("Ctrl+Alt+K");
    check(combo && combo->vk == 'K' && combo->modifiers == (MOD_CONTROL | MOD_ALT), "hotkey: Ctrl+Alt+K");
    check(parse_hotkey("F9").has_value(), "hotkey: bare F key allowed");
    check(!parse_hotkey("D"), "hotkey: bare letter rejected");
    auto chord = parse_hotkey("Ctrl+Shift+Alt");
    check(chord && chord->vk == 0 && chord->modifiers == (MOD_CONTROL | MOD_SHIFT | MOD_ALT), "hotkey: Ctrl+Shift+Alt (modifiers only)");
    check(parse_hotkey("Alt+Ctrl").has_value(), "hotkey: two modifiers are enough");
    check(!parse_hotkey("Ctrl"), "hotkey: a single modifier rejected");
    check(!parse_hotkey("Ctrl+Ctrl"), "hotkey: the same modifier twice rejected");
    check(!parse_hotkey("Ctrl+Shift+"), "hotkey: trailing plus rejected");
    check(!parse_hotkey("Ctrl+Space"), "hotkey: Space rejected");
    check(!parse_hotkey("Ctrl+D+X"), "hotkey: two keys rejected");

    {
        ModifierTracker keys;
        const unsigned want = MOD_CONTROL | MOD_SHIFT | MOD_ALT;
        check(!keys.update(VK_LCONTROL, true, want) && !keys.update(VK_LSHIFT, true, want), "modifiers: not yet while building up");
        check(keys.update(VK_LMENU, true, want), "modifiers: fires when the last one goes down");
        check(!keys.update(VK_LMENU, true, want), "modifiers: key repeat does not fire again");
        check(!keys.update('K', true, want), "modifiers: an ordinary key never fires");
        keys.update(VK_LMENU, false, want);
        check(keys.update(VK_RMENU, true, want), "modifiers: fires again after releasing and pressing (right Alt counts)");
        keys.update(VK_LWIN, true, want);
        keys.update(VK_LWIN, false, want);
        check(!keys.update(VK_LSHIFT, false, want), "modifiers: releasing never fires");
        ModifierTracker extra;
        extra.update(VK_LCONTROL, true, want), extra.update(VK_LSHIFT, true, want), extra.update(VK_LWIN, true, want);
        check(!extra.update(VK_LMENU, true, want), "modifiers: exactly the wanted set, an extra Win key blocks it");
    }
}
