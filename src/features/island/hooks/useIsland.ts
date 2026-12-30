import { useCallback, useEffect, useRef, useState } from "react";
import { setIslandHitArea } from "../../../lib/island-window";
import { useMediaPlaying } from "../../media/hooks/useMediaPlaying";
import { useAnimation } from "../../animations/hooks/useAnimation";
import { useVoiceCommands } from "../../dictation/hooks/useVoiceCommands";
import type { IslandSize } from "../../../lib/island-window";
import { getSettings } from "../../settings/api";
import type { IslandSettings } from "../../settings/types";
import { hitSize, SIZES, TRANSITION_MS } from "../sizes";

function reportHitArea(pill: IslandSize, side: boolean) {
  setIslandHitArea(hitSize(pill, side)).catch((error: unknown) => {
    console.error("Failed to update island hit area", error);
  });
}

/**
 * Expanded state plus click-through sync. The native window never resizes;
 * the clickable area grows immediately and shrinks after the collapse animation.
 * Clicks and voice commands share the same stable, idempotent open/close actions.
 */
const DEFAULT_VIEW: IslandSettings = {
  showAnimation: true,
  showUsage: true,
  autoCollapseSeconds: 0,
  weather: false,
  weatherLat: null,
  weatherLon: null,
  weatherPlace: "",
};

export function useIsland(side: boolean) {
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState(DEFAULT_VIEW);
  const collapseTimer = useRef<number>(undefined);
  const mediaPlaying = useMediaPlaying();
  const frame = useAnimation(expanded, mediaPlaying);
  const isOpen = useRef(false); // mirrors `expanded` so actions never go stale

  useEffect(() => {
    const { collapsed, expanded: open } = SIZES[side ? "side" : "flat"];
    if (expanded) {
      reportHitArea(open, side);
      return;
    }
    const timer = window.setTimeout(() => reportHitArea(collapsed, side), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [expanded, side]);

  const close = useCallback(() => {
    if (!isOpen.current) return;
    isOpen.current = false;
    window.clearTimeout(collapseTimer.current);
    console.debug("[island] collapse");
    setExpanded(false);
  }, []);

  const open = useCallback(() => {
    if (isOpen.current) return;
    isOpen.current = true;
    console.debug("[island] expand");
    setExpanded(true);
    // Settings are read on every open, so changes from the settings window apply without a restart.
    getSettings()
      .then(({ island }) => {
        setView(island);
        window.clearTimeout(collapseTimer.current);
        if (island.autoCollapseSeconds > 0 && isOpen.current) {
          collapseTimer.current = window.setTimeout(
            close,
            island.autoCollapseSeconds * 1000,
          );
        }
      })
      .catch((e: unknown) => console.error("island settings", e));
  }, [close]);

  const toggle = useCallback(() => (isOpen.current ? close() : open()), [open, close]);
  useVoiceCommands({ expand: open, collapse: close });

  return { expanded, frame, toggle, view };
}
