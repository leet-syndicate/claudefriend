import { useState } from "react";
import { ASPECT, type View } from "./types";

const MIN_WIDTH = 1.5; // degrees: villages separate, borders don't turn into huge straight lines
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

function inside({ x, y, w }: View): View {
  const width = clamp(w, MIN_WIDTH, 360);
  return {
    w: width,
    x: clamp(x, 0, 360 - width),
    y: clamp(y, 0, (360 - width) / ASPECT),
  };
}

export function useMapView() {
  const [view, setView] = useState<View>({ x: 0, y: 0, w: 360 });

  /** Zooms keeping the point (px, py) where it is; the middle if none is given. */
  const zoom = (factor: number, px?: number, py?: number) =>
    setView((v) => {
      const w = clamp(v.w * factor, MIN_WIDTH, 360);
      const cx = px ?? v.x + v.w / 2;
      const cy = py ?? v.y + v.w / ASPECT / 2;
      const scale = w / v.w;
      return inside({ w, x: cx - (cx - v.x) * scale, y: cy - (cy - v.y) * scale });
    });

  const pan = (dx: number, dy: number) =>
    setView((v) => inside({ w: v.w, x: v.x + dx, y: v.y + dy }));

  return { view, zoom, pan };
}
