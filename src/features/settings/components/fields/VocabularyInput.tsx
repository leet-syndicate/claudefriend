import { useState } from "react";

interface VocabularyInputProps {
  value: string;
  onChange: (vocabulary: string) => void;
  disabled: boolean;
}

/** Saves on blur, so the engine isn't reconfigured on every keystroke. */
export function VocabularyInput({ value, onChange, disabled }: VocabularyInputProps) {
  const [text, setText] = useState(value);

  return (
    <label className="block py-4 text-sm text-white">
      Custom vocabulary
      <span className="mt-1 block text-xs text-white/45">
        Project names, variables and unusual words, one per line or separated by commas.
        Saved when you click elsewhere.
      </span>
      <textarea
        value={text}
        disabled={disabled}
        rows={5}
        maxLength={1500}
        spellCheck={false}
        placeholder={"ClaudeFriend\nuseDictationState"}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => text !== value && onChange(text)}
        className="mt-3 w-full resize-y rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none select-text placeholder:text-white/30 focus:border-white/30 disabled:opacity-40"
      />
    </label>
  );
}
