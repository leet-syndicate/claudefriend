import { useState } from "react";

interface BuzzwordInputProps {
  value: string;
  onChange: (buzzword: string) => void;
  disabled: boolean;
}

/** Saves on blur or Enter, so the engine isn't restarted on every keystroke. */
export function BuzzwordInput({ value, onChange, disabled }: BuzzwordInputProps) {
  const [text, setText] = useState(value);

  const commit = () => {
    const next = text.trim();
    if (next !== value) onChange(next);
  };

  return (
    <input
      aria-label="Buzzword"
      value={text}
      disabled={disabled}
      placeholder="off"
      maxLength={30}
      spellCheck={false}
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      className="w-36 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white outline-none select-text placeholder:text-white/30 focus:border-white/30 disabled:opacity-40"
    />
  );
}
