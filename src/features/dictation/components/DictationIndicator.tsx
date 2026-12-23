import type { DictationState } from "../types";

const BAR_DELAYS = [0, 0.15, 0.3, 0.45];

/** Equalizer while listening, pulsing dots while transcribing, red dot on error. */
export function DictationIndicator({ dictation }: { dictation: DictationState }) {
  if (dictation.state === "listening") {
    return (
      <span
        role="status"
        aria-label="Listening"
        className="flex h-4 items-center gap-[3px]"
      >
        {BAR_DELAYS.map((delay) => (
          <span
            key={delay}
            style={{ animationDelay: `${delay}s` }}
            className="animate-eq bg-claude h-full w-[3px] rounded-full"
          />
        ))}
      </span>
    );
  }
  if (dictation.state === "transcribing") {
    return (
      <span role="status" aria-label="Transcribing" className="flex items-center gap-1">
        {BAR_DELAYS.slice(0, 3).map((delay) => (
          <span
            key={delay}
            style={{ animationDelay: `${delay}s` }}
            className="bg-claude size-1.5 animate-pulse rounded-full"
          />
        ))}
      </span>
    );
  }
  if (dictation.state === "error") {
    return (
      <span
        role="alert"
        aria-label={dictation.message}
        className="size-2 rounded-full bg-red-500"
      />
    );
  }
  return null;
}
