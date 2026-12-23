import claudeIcon from "../../../../assets/icons/claude.svg";
import { DictationIndicator } from "../../dictation/components/DictationIndicator";
import type { DictationState } from "../../dictation/types";

export function Collapsed({ dictation }: { dictation: DictationState }) {
  const active = dictation.state !== "idle";

  return (
    <div className="relative flex h-full items-center justify-center">
      {/* Slides aside while dictating, and takes the space back afterwards. */}
      <div
        className={`ease-island flex items-center gap-2 transition-transform duration-300 ${active ? "-translate-x-4" : ""}`}
      >
        <img src={claudeIcon} alt="" draggable={false} className="size-5" />
        <span className="text-xs font-medium tracking-wide text-white/70">Claude</span>
      </div>
      <div className="absolute top-1/2 right-9 -translate-y-1/2">
        <DictationIndicator dictation={dictation} />
      </div>
    </div>
  );
}
