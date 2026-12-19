import { useEffect, useState } from "react";
import { hotkeyFromEvent } from "./hotkey";

interface HotkeyRecorderProps {
  value: string;
  onChange: (hotkey: string) => void;
  disabled: boolean;
}

/** Click, then press the new combo. Esc cancels. */
export function HotkeyRecorder({ value, onChange, disabled }: HotkeyRecorderProps) {
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!recording) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation(); // Esc here must not close the window
      if (event.key === "Escape") return setRecording(false);
      const combo = hotkeyFromEvent(event);
      if (!combo) return; // a lone modifier or an unusable key: keep waiting
      setRecording(false);
      if (combo !== value) onChange(combo);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [recording, value, onChange]);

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
      {recording ? "Press a key combo…" : value.replaceAll("+", " + ")}
    </button>
  );
}
