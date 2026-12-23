import { FLARE } from "../sizes";

interface FlareProps {
  side: "left" | "right";
}

/** Black corner with a concave quarter-circle cut, blending the pill into the screen edge. */
export function Flare({ side }: FlareProps) {
  const left = side === "left";
  return (
    <div
      aria-hidden
      className="absolute top-0"
      style={{
        width: FLARE,
        height: FLARE,
        [left ? "right" : "left"]: "100%",
        background: `radial-gradient(circle at ${left ? "0" : "100%"} 100%, transparent ${FLARE - 0.5}px, black ${FLARE}px)`,
      }}
    />
  );
}
