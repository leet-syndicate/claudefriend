#include "input/clipboard.hpp"

#include <windows.h>

namespace {

// Another app (a clipboard manager, a remote desktop) often holds the clipboard for a moment.
bool open_clipboard() {
    for (int i = 0; i < 25; ++i) {
        if (OpenClipboard(nullptr)) return true;
        Sleep(20);
    }
    return false;
}

}  // namespace

std::wstring clipboard_text() {
    std::wstring text;
    if (open_clipboard()) {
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
    if (!open_clipboard()) return false;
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
