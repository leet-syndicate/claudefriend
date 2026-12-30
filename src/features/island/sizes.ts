import type { IslandSize } from "../../lib/island-window";

/** On the sides the closed island is a vertical strip; open, it is the same panel everywhere. */
export const SIZES = {
  flat: {
    collapsed: { width: 180, height: 36 },
    expanded: { width: 420, height: 160 },
  },
  side: {
    collapsed: { width: 36, height: 180 },
    expanded: { width: 420, height: 160 },
  },
} as const;

/** Radius of the concave curves joining the pill to the screen edge. */
export const FLARE = 16;

/** Must match the CSS transition duration on the pill. */
export const TRANSITION_MS = 350;

/** Clickable area for a pill size: the pill plus a flare at each end. */
export function hitSize(pill: IslandSize, side: boolean): IslandSize {
  return side
    ? { width: pill.width, height: pill.height + FLARE * 2 }
    : { width: pill.width + FLARE * 2, height: pill.height };
}
