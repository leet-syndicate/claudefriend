import { useDeferredValue, useMemo, useState } from "react";
import { searchCities } from "./search";
import type { City } from "./types";

interface CitySearchProps {
  cities: readonly City[];
  onPick: (city: City) => void;
}

/** Optional: find a place by name instead of clicking it. */
export function CitySearch({ cities, onPick }: CitySearchProps) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const found = useMemo(() => searchCities(cities, deferred), [cities, deferred]);

  return (
    <div className="relative mb-2">
      <input
        aria-label="Search for a city"
        value={query}
        placeholder="Or search for your town…"
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && found[0] && onPick(found[0])}
        className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white outline-none select-text placeholder:text-white/30 focus:border-claude"
      />
      {found.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-white/10 bg-neutral-900 text-xs">
          {found.map((city) => {
            const [name, lon, lat, country] = city;
            return (
              <li key={`${name} ${lon} ${lat}`}>
                <button
                  type="button"
                  onClick={() => onPick(city)}
                  className="flex w-full justify-between px-3 py-1.5 text-left outline-none hover:bg-white/10 focus-visible:bg-white/10"
                >
                  <span>
                    {name}, {country}
                  </span>
                  <span className="text-white/35">
                    {lat}°, {lon}°
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
