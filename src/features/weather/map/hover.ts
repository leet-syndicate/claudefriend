import { LAYOUT_WIDTH, visibleCities } from "./labels";
import type { City, View } from "./types";

/**
 * The city the pointer is on (x, y in SVG units), or nothing. A labelled city wins, so pointing at
 * "London" never picks a suburb hidden beneath it.
 */
export function cityNear(cities: readonly City[], view: View, x: number, y: number) {
  const pixel = view.w / LAYOUT_WIDTH;
  const closest = (list: readonly City[], pixels: number) => {
    let found: City | undefined;
    let best = pixels * pixel;
    for (const city of list) {
      const distance = Math.hypot(city[1] + 180 - x, 90 - city[2] - y);
      if (distance < best) [found, best] = [city, distance];
    }
    return found;
  };
  return closest(visibleCities(cities, view), 16) ?? closest(cities, 12);
}
