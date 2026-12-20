import { useCallback, useEffect, useRef, useState } from "react";
import { setIslandHitArea } from "../../lib/island-window";
import { useMediaPlaying } from "../media/useMediaPlaying";
import { useAnimation } from "../animations/useAnimation";
import { useVoiceCommands } from "../dictation/useVoiceCommands";
import type { IslandSize } from "../../lib/island-window";
import { COLLAPSED, EXPANDED, TRANSITION_MS, windowSize } from "./sizes";

function reportHitArea(pill: IslandSize) {
  setIslandHitArea(windowSize(pill)).catch((error: unknown) => {
    console.error("Failed to update island hit area", error);
  });
}

/**
 * Expanded state plus click-through sync. The native window never resizes;
 * the clickable area grows immediately and shrinks after the collapse animation.
 * Clicks and voice commands share the same stable, idempotent open/close actions.
 */
export function useIsland() {
  const [expanded, setExpanded] = useState(false);
  const mediaPlaying = useMediaPlaying();
  const frame = useAnimation(expanded, mediaPlaying);
  const timer = useRef<number>(undefined);
  const isOpen = useRef(false); // mirrors `expanded` so actions never go stale

  useEffect(() => {
    reportHitArea(COLLAPSED);
    return () => window.clearTimeout(timer.current);
  }, []);

  const open = useCallback(() => {
    if (isOpen.current) return;
    isOpen.current = true;
    console.debug("[island] expand");
    window.clearTimeout(timer.current);
    reportHitArea(EXPANDED);
    setExpanded(true);
  }, []);

  const close = useCallback(() => {
    if (!isOpen.current) return;
    isOpen.current = false;
    console.debug("[island] collapse");
    setExpanded(false);
    timer.current = window.setTimeout(() => reportHitArea(COLLAPSED), TRANSITION_MS);
  }, []);

  const toggle = useCallback(() => (isOpen.current ? close() : open()), [open, close]);
  useVoiceCommands({ expand: open, collapse: close });

  return { expanded, frame, toggle };
}
