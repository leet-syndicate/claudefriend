import { useClaudeUsage } from "../../claude-usage/hooks/useClaudeUsage";
import { useDictationState } from "../../dictation/hooks/useDictationState";
import { useMicSilent } from "../../dictation/hooks/useMicSilent";
import { Collapsed } from "./Collapsed";
import { DownloadPercent } from "./DownloadPercent";
import { Expanded } from "./Expanded";
import { Flare } from "./Flare";
import { MicWarning } from "./MicWarning";
import { SettingsButton } from "./SettingsButton";
import { COLLAPSED, EXPANDED, TRANSITION_MS } from "../sizes";
import { useIsland } from "../hooks/useIsland";

export function Island() {
  const { expanded, frame, toggle, view } = useIsland();
  const usage = useClaudeUsage(expanded);
  const dictation = useDictationState();
  const micSilent = useMicSilent();
  const size = expanded ? EXPANDED : COLLAPSED;

  return (
    <div className="flex h-full w-full justify-center">
      <div
        style={{
          width: size.width,
          height: size.height,
          transitionDuration: `${TRANSITION_MS}ms`,
        }}
        className="ease-island relative transition-[width,height]"
      >
        <Flare side="left" />
        <Flare side="right" />
        <button
          type="button"
          onClick={toggle}
          className="relative size-full overflow-hidden rounded-b-[22px] bg-black text-left text-white outline-none"
        >
          {/* Both views stay mounted at fixed widths and cross-fade, so text never reflows mid-animation. */}
          <div
            style={{ width: COLLAPSED.width, height: COLLAPSED.height }}
            className={`absolute top-0 left-1/2 -translate-x-1/2 transition-opacity duration-150 ${expanded ? "opacity-0" : "opacity-100 delay-200"}`}
          >
            <Collapsed dictation={dictation} />
          </div>
          <div
            style={{ width: EXPANDED.width, height: EXPANDED.height }}
            className={`absolute top-0 left-1/2 -translate-x-1/2 transition-opacity duration-200 ${expanded ? "opacity-100 delay-100" : "opacity-0"}`}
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
        <MicWarning expanded={expanded} silent={micSilent} />
        <DownloadPercent expanded={expanded} />
      </div>
    </div>
  );
}
