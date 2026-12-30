import type { City, Picked } from "./types";

const round = (n: number) => Math.round(n * 10) / 10;

/** A city chosen by name. Coordinates are rounded to about 10 km. */
export function pickCity([name, lon, lat, country]: City): Picked {
  return { lat: round(lat), lon: round(lon), place: `${name}, ${country}` };
}

/** A clicked point, rounded to about 10 km and named after the nearest known city. */
export function pickAt(lat: number, lon: number, cities: readonly City[]): Picked {
  const shrink = Math.cos((lat * Math.PI) / 180);
  let name = "";
  let best = 3; // degrees; farther than this, the coordinates say more than a city name
  for (const [city, cityLon, cityLat] of cities) {
    const distance = Math.hypot((cityLon - lon) * shrink, cityLat - lat);
    if (distance < best) [name, best] = [city, distance];
  }
  const place = name ? `Near ${name}` : `${round(lat)}°, ${round(lon)}°`;
  return { lat: round(lat), lon: round(lon), place };
}
