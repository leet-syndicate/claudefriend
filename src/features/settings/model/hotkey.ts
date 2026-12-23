const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "AltGraph", "Meta"]);

export function isModifierKey(event: KeyboardEvent): boolean {
  return MODIFIER_KEYS.has(event.key);
}

/** The modifiers held in this event, in display order ("Ctrl", "Shift", "Alt", "Win"). */
export function modifiersFromEvent(event: KeyboardEvent): string[] {
  return [
    event.ctrlKey && "Ctrl",
    event.shiftKey && "Shift",
    event.altKey && "Alt",
    event.metaKey && "Win",
  ].filter((m): m is string => typeof m === "string");
}

/** Turns a key press into "Ctrl+Shift+D" form, or null if it isn't a usable global hotkey. */
export function hotkeyFromEvent(event: KeyboardEvent): string | null {
  const code = event.code;
  let key: string | null = null;
  if (/^Key[A-Z]$/.test(code)) key = code.slice(3);
  else if (/^Digit[0-9]$/.test(code)) key = code.slice(5);
  else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) key = code;
  if (!key) return null;

  const modifiers = modifiersFromEvent(event);
  // Typing keys alone would be stolen from every app, so they need a modifier.
  if (modifiers.length === 0 && !key.startsWith("F")) return null;
  return [...modifiers, key].join("+");
}
