import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { SettingRow } from "../components/controls/SettingRow";
import type { IslandSettings } from "../types";

interface WeatherPlaceProps {
  island: IslandSettings;
  onChoose: () => void;
}

/** The chosen spot, whether the weather arrives for it, and the button that opens the map. */
export function WeatherPlace({ island, onChoose }: WeatherPlaceProps) {
  const { weather, weatherLat, weatherLon, weatherPlace } = island;
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!weather || weatherLat === null) return;
    // Waits a moment so the new place is saved before Rust reads it.
    const timer = window.setTimeout(() => {
      invoke<number | null>("get_weather")
        .then((code) => code !== null && setStatus("Weather is working."))
        .catch((e: unknown) => setStatus(String(e)));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [weather, weatherLat, weatherLon]);

  const chosen = weatherLat === null ? "Not chosen yet." : `${weatherPlace}. ${status}`;
  return (
    <SettingRow title="Location" description={chosen}>
      <button
        type="button"
        onClick={onChoose}
        className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/40"
      >
        Choose on map
      </button>
    </SettingRow>
  );
}
