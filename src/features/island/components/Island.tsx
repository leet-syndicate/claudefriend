import { useClaudeUsage } from "../../claude-usage/hooks/useClaudeUsage";
import { useDictationState } from "../../dictation/hooks/useDictationState";
import { useMicSilent } from "../../dictation/hooks/useMicSilent";
import { Collapsed } from "./Collapsed";
import { DownloadPercent } from "./DownloadPercent";
import { DragBlob } from "./DragBlob";
import { Expanded } from "./Expanded";
import { Flare } from "./Flare";
import { MicWarning } from "./MicWarning";
import { SettingsButton } from "./SettingsButton";
import { isSide, LAYOUT } from "../layout";
import { SIZES, TRANSITION_MS } from "../sizes";
import { useIsland } from "../hooks/useIsland";
import { useIslandDrag } from "../hooks/useIslandDrag";

export function Island() {
  const { edge, dragging, dragHandlers, wasDragged } = useIslandDrag();
  const side = isSide(edge);
  const { expanded, frame, toggle, view } = useIsland(side);
  const usage = useClaudeUsage(expanded);
  const dictation = useDictationState();
  const micSilent = useMicSilent();
  const sizes = SIZES[side ? "side" : "flat"];
  const size = expanded ? sizes.expanded : sizes.collapsed;
  const { stage, anchor, corners } = LAYOUT[edge];

  if (dragging) return <DragBlob />;

  return (
    <div className={`flex h-full w-full ${stage}`}>
      <div
        style={{ ...size, transitionDuration: `${TRANSITION_MS}ms` }}
        className="ease-island relative transition-[width,height]"
      >
        <Flare edge={edge} start />
        <Flare edge={edge} start={false} />
        <button
          type="button"
          {...dragHandlers}
          onClick={() => {
            if (!wasDragged()) toggle();
          }}
          className={`relative size-full touch-none overflow-hidden bg-black text-left text-white outline-none ${corners}`}
        >
          {/* Both views stay mounted at fixed sizes and cross-fade, so text never reflows mid-animation. */}
          <div
            style={sizes.collapsed}
            className={`absolute ${anchor} transition-opacity duration-150 ${expanded ? "opacity-0" : "opacity-100 delay-200"}`}
          >
            <Collapsed dictation={dictation} side={side} />
          </div>
          <div
            style={sizes.expanded}
            className={`absolute ${anchor} transition-opacity duration-200 ${expanded ? "opacity-100 delay-100" : "opacity-0"}`}
          >
            <Expanded
              frame={view.showAnimation ? frame : undefined}
              usage={usage}
              showUsage={view.showUsage}
              dictation={dictation}
            />
          </div>
        </button>
        <SettingsButton visible={expanded} />
        <MicWarning expanded={expanded} silent={micSilent} side={side} />
        <DownloadPercent expanded={expanded} side={side} />
      </div>
    </div>
  );
}
