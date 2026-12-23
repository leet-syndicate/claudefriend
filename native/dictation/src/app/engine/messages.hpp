#pragma once
#include <windows.h>

// Thread messages the engine's loop understands.
inline constexpr UINT kEnable = WM_APP + 1, kDisable = WM_APP + 2;
inline constexpr UINT kModifierHotkey = WM_APP + 3;  // posted by the modifier hook
inline constexpr UINT kPing = WM_APP + 4;  // the app checking that the message loop is still running
