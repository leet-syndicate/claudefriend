import { useState } from "react";

interface TextFieldProps {
  label: string;
  value: string;
  placeholder: string;
  secret?: boolean;
  onCommit: (value: string) => void;
}

/** Saves on blur or Enter, not on every keystroke. A secret field empties itself. */
export function TextField({
  label,
  value,
  placeholder,
  secret,
  onCommit,
}: TextFieldProps) {
  const [text, setText] = useState(value);

  const commit = () => {
    const next = text.trim();
    if (next !== value) onCommit(next);
    if (secret) setText("");
  };

  return (
    <input
      aria-label={label}
      type={secret ? "password" : "text"}
      value={text}
      placeholder={placeholder}
      spellCheck={false}
      autoComplete="off"
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      className="w-56 shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white outline-none select-text placeholder:text-white/30 focus:border-claude"
    />
  );
}
