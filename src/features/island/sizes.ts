import type { IslandSize } from "../../lib/island-window";

export const COLLAPSED: IslandSize = { width: 180, height: 36 };
export const EXPANDED: IslandSize = { width: 420, height: 160 };

/** Radius of the concave curves joining the pill to the screen edge. */
export const FLARE = 16;

/** Must match the CSS transition duration on the pill. */
export const TRANSITION_MS = 350;

/** Native window size for a pill size: the pill plus a flare on each side. */
export function windowSize(pill: IslandSize): IslandSize {
  return { width: pill.width + FLARE * 2, height: pill.height };
}
