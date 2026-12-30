import type { City } from "./types";

/** Lowercase without accents, so "zurich" finds "Zürich". */
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** Up to `limit` places whose name starts with the query; exact names first, then by size. */
export function searchCities(cities: readonly City[], query: string, limit = 8): City[] {
  const wanted = plain(query);
  if (wanted.length < 2) return [];
  const exact: City[] = [];
  const partial: City[] = [];
  for (const city of cities) {
    const name = plain(city[0]);
    const other = city[4] ? plain(city[4]).split("|") : [];
    if (name === wanted || other.includes(wanted)) exact.push(city);
    else if (partial.length < limit && name.startsWith(wanted)) partial.push(city);
  }
  // Many places share a name (33 Springfields), so exact matches all stay in the list.
  return [...exact, ...partial].slice(0, Math.max(limit, exact.length));
}
