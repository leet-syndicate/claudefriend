#include "input/typer.hpp"

#include <windows.h>

#include <cwchar>
#include <string>

#include "core/text.hpp"

namespace {

void key(WORD vk, bool up) {
    INPUT input{};
    input.type = INPUT_KEYBOARD;
    input.ki.wVk = vk;
    input.ki.dwFlags = up ? KEYEVENTF_KEYUP : 0;
    SendInput(1, &input, sizeof(INPUT));
}

bool send_unit(wchar_t unit) {
    INPUT pair[2]{};
    for (int i = 0; i < 2; ++i) {
        pair[i].type = INPUT_KEYBOARD;
        pair[i].ki.wScan = unit;
        pair[i].ki.dwFlags = KEYEVENTF_UNICODE | (i ? KEYEVENTF_KEYUP : 0);
    }
    return SendInput(2, pair, sizeof(INPUT)) == 2;
}

// Terminals take injected Unicode keys fine (and handle Ctrl+V differently), so keep typing there.
bool focused_is_terminal() {
    wchar_t name[64]{};
    GetClassNameW(GetForegroundWindow(), name, 64);
    return !wcscmp(name, L"CASCADIA_HOSTING_WINDOW_CLASS") || !wcscmp(name, L"ConsoleWindowClass");
}

std::wstring clipboard_text() {
    std::wstring text;
    if (OpenClipboard(nullptr)) {
        if (HANDLE data = GetClipboardData(CF_UNICODETEXT)) {
            if (auto* chars = static_cast<const wchar_t*>(GlobalLock(data))) {
                text = chars;
                GlobalUnlock(data);
            }
        }
        CloseClipboard();
    }
    return text;
}

bool set_clipboard_text(const std::wstring& text) {
    if (!OpenClipboard(nullptr)) return false;
    EmptyClipboard();
    size_t bytes = (text.size() + 1) * sizeof(wchar_t);
    HGLOBAL memory = GlobalAlloc(GMEM_MOVEABLE, bytes);
    bool ok = false;
    if (memory) {
        if (void* dest = GlobalLock(memory)) {
            memcpy(dest, text.c_str(), bytes);
            GlobalUnlock(memory);
            ok = SetClipboardData(CF_UNICODETEXT, memory) != nullptr;
        }
        if (!ok) GlobalFree(memory);  // the clipboard owns it only after success
    }
    CloseClipboard();
    return ok;
}

bool type_keys(const std::wstring& text) {
    for (wchar_t unit : text) {
        if (!send_unit(unit)) return false;
        Sleep(2);
    }
    return true;
}

// Apps like the new Notepad garble injected Unicode keys, so paste instead.
// shortcut: only text on the clipboard is restored afterwards (an image there would be lost).
bool paste(const std::wstring& text) {
    std::wstring previous = clipboard_text();
    if (!set_clipboard_text(text)) return false;
    key(VK_CONTROL, false);
    key('V', false);
    key('V', true);
    key(VK_CONTROL, true);
    Sleep(250);  // let the app read the clipboard before we put the old text back
    if (!previous.empty()) set_clipboard_text(previous);
    return true;
}

}  // namespace

bool type_text(const std::string& utf8) {
    // Fails when the target runs as administrator (UIPI blocks injected input).
    std::wstring text = to_wide(utf8);
    // In a terminal a typed newline is Enter and would send a half-finished message.
    if (focused_is_terminal()) return type_keys(single_line(text));
    for (size_t i = 0; (i = text.find(L'\n', i)) != std::wstring::npos; i += 2) text.insert(i, 1, L'\r');
    return paste(text);
}

void wait_for_modifiers_released() {
    auto down = [](int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; };
    for (int i = 0; i < 300 && (down(VK_CONTROL) || down(VK_SHIFT) || down(VK_MENU)); ++i) Sleep(10);
}
