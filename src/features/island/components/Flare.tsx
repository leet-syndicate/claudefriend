import type { Edge } from "../../../lib/island-window";
import { isSide } from "../layout";
import { FLARE } from "../sizes";

interface FlareProps {
  edge: Edge;
  /** Before the pill (left of it, or above it on the sides), else after it. */
  start: boolean;
}

/** Black corner with a concave quarter-circle cut, blending the pill into the screen edge. */
export function Flare({ edge, start }: FlareProps) {
  const side = isSide(edge);
  const outward = side ? (start ? "bottom" : "top") : start ? "right" : "left";
  // The cut circle sits in the corner away from both the pill and the screen edge.
  const x = side ? (edge === "left" ? 100 : 0) : start ? 0 : 100;
  const y = side ? (start ? 0 : 100) : edge === "top" ? 100 : 0;
  return (
    <div
      aria-hidden
      className="absolute"
      style={{
        width: FLARE,
        height: FLARE,
        [edge]: 0,
        [outward]: "100%",
        background: `radial-gradient(circle at ${x}% ${y}%, transparent ${FLARE - 0.5}px, black ${FLARE}px)`,
      }}
    />
  );
}
