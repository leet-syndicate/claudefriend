import { ASPECT, type City, type View } from "./types";

const MAX = 45;
/** The map is laid out as if it were this many pixels wide. */
export const LAYOUT_WIDTH = 850;

/** The biggest cities in view whose names fit without overlapping. */
export function visibleCities(cities: readonly City[], { x, y, w }: View): City[] {
  const scale = LAYOUT_WIDTH / w;
  const boxes: { left: number; right: number; top: number }[] = [];
  const shown: City[] = [];
  for (const city of cities) {
    const px = (city[1] + 180 - x) * scale;
    const py = (90 - city[2] - y) * scale;
    const right = px + 14 + city[0].length * 6.6; // the font is monospaced
    if (px < 4 || right > LAYOUT_WIDTH || py < 8 || py > LAYOUT_WIDTH / ASPECT - 8)
      continue;
    const covered = boxes.some(
      (b) => px - 12 < b.right && right + 12 > b.left && Math.abs(py - b.top) < 20,
    );
    if (covered) continue;
    boxes.push({ left: px, right, top: py });
    if (shown.push(city) === MAX) break;
  }
  return shown;
}
