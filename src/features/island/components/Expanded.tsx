import type { Frame } from "../../animations/hooks/useAnimator";
import { UsageBars } from "../../claude-usage/components/UsageBars";
import type { UsageState } from "../../claude-usage/types";
import { DictationIndicator } from "../../dictation/components/DictationIndicator";
import type { DictationState } from "../../dictation/types";

interface ExpandedProps {
  frame: Frame | undefined;
  usage: UsageState;
  showUsage: boolean;
  dictation: DictationState;
}

export function Expanded({ frame, usage, showUsage, dictation }: ExpandedProps) {
  return (
    <div className="relative flex h-full items-center px-3">
      {frame && (
        <img
          key={frame.key}
          src={frame.src}
          alt=""
          draggable={false}
          className="size-36 shrink-0 object-contain"
        />
      )}
      {showUsage && <UsageBars {...usage} />}
      <div className="absolute bottom-3 left-1/2 flex max-w-48 -translate-x-1/2 items-center gap-2 text-[10px] text-white/50">
        {dictation.state === "error" && (
          <span className="truncate">{dictation.message}</span>
        )}
        <DictationIndicator dictation={dictation} />
      </div>
    </div>
  );
}
