import claudeIcon from "../../../../assets/icons/claude.svg";
import { DictationIndicator } from "../../dictation/components/DictationIndicator";
import type { DictationState } from "../../dictation/types";

interface CollapsedProps {
  dictation: DictationState;
  side: boolean;
}

export function Collapsed({ dictation, side }: CollapsedProps) {
  const active = dictation.state !== "idle";

  return (
    <div
      className={`relative flex h-full items-center justify-center ${side ? "flex-col" : ""}`}
    >
      {/* Slides aside while dictating, and takes the space back afterwards. */}
      <div
        className={`ease-island flex items-center gap-2 transition-transform duration-300 ${side ? "flex-col" : ""} ${active ? (side ? "-translate-y-4" : "-translate-x-4") : ""}`}
      >
        <img src={claudeIcon} alt="" draggable={false} className="size-5" />
        {/* Upright letters stacked top to bottom, as in Japanese writing. */}
        <span
          className={`text-xs font-medium tracking-wide text-white/70 ${side ? "[text-orientation:upright] [writing-mode:vertical-rl]" : ""}`}
        >
          Claude
        </span>
      </div>
      <div
        className={`absolute ${side ? "bottom-6 left-1/2 -translate-x-1/2" : "top-1/2 right-9 -translate-y-1/2"}`}
      >
        <DictationIndicator dictation={dictation} />
      </div>
    </div>
  );
}
