import { useEffect, useState } from "react";
import { hotkeyFromEvent, isModifierKey, modifiersFromEvent } from "../../model/hotkey";

interface HotkeyRecorderProps {
  value: string;
  onChange: (hotkey: string) => void;
  disabled: boolean;
}

/**
 * Click, then press the new combo. Esc cancels.
 * A combo can end in a key (Ctrl+Shift+D) or be modifiers only (Ctrl+Shift+Alt): hold two or more
 * modifiers and let go. While you hold them the button shows what it has caught so far.
 */
export function HotkeyRecorder({ value, onChange, disabled }: HotkeyRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [held, setHeld] = useState<string[]>([]);

  useEffect(() => {
    if (!recording) return;
    let peak: string[] = []; // the most modifiers down at once during this chord
    let spoiled = false; // an unusable key joined the chord, so letting go must not commit it

    const finish = (combo: string) => {
      setRecording(false);
      if (combo !== value) onChange(combo);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation(); // Esc here must not close the window
      if (event.key === "Escape") return setRecording(false);
      if (isModifierKey(event)) {
        const now = modifiersFromEvent(event);
        if (now.length > peak.length) peak = now;
        setHeld(now);
        return;
      }
      const combo = hotkeyFromEvent(event);
      if (combo) return finish(combo);
      spoiled = true; // e.g. Ctrl+Shift+Space: not usable, keep waiting
    };
    const onKeyUp = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const now = modifiersFromEvent(event);
      setHeld(now);
      if (!isModifierKey(event)) return;
      if (now.length === 0) {
        // Everything released: a modifiers-only chord of two or more is the answer.
        if (peak.length >= 2 && !spoiled) return finish(peak.join("+"));
        peak = [];
        spoiled = false;
      } else if (peak.length >= 2 && !spoiled && now.length < peak.length) {
        finish(peak.join("+")); // let go of one while still holding the rest
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      setHeld([]);
    };
  }, [recording, value, onChange]);

  const label = !recording
    ? value.replaceAll("+", " + ")
    : held.length > 0
      ? `${held.join(" + ")} …`
      : "Press a key combo…";

  return (
    <button
      type="button"
      aria-label="Hotkey"
      disabled={disabled}
      onClick={() => setRecording((r) => !r)}
      onBlur={() => setRecording(false)}
      className={`rounded-md border px-2.5 py-1 text-xs outline-none disabled:opacity-40 ${
        recording
          ? "border-claude bg-claude/10 text-claude"
          : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
      }`}
    >
      {label}
    </button>
  );
}
