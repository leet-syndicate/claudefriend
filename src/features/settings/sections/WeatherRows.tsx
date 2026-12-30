import { lazy, Suspense, useState } from "react";
import { Dropdown } from "../components/controls/Dropdown";
import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { WeatherConsent } from "./WeatherConsent";
import { WeatherPlace } from "./WeatherPlace";
import type { SectionProps } from "./types";

const MapDialog = lazy(() => import("../../weather/MapDialog"));

export function WeatherRows({ ctx }: Pick<SectionProps, "ctx">) {
  const i = ctx.settings?.island;
  const [asking, setAsking] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  if (!i) return null;
  const on = i.weather;
  return (
    <>
      <SettingRow
        title="Weather animations"
        description="Claude now and then shows your weather while idle. Uses the Open-Meteo online service."
      >
        <Toggle
          label="Weather animations"
          checked={on || asking}
          onChange={(wanted) => {
            setAsking(wanted && !on);
            if (!wanted) ctx.updateIsland({ weather: false });
          }}
        />
      </SettingRow>
      <Dropdown open={asking && !on}>
        <WeatherConsent
          onAgree={() => {
            setAsking(false);
            ctx.updateIsland({ weather: true });
          }}
          onDecline={() => setAsking(false)}
        />
      </Dropdown>
      <Dropdown open={on}>
        <WeatherPlace
          key={`${i.weatherLat},${i.weatherLon}`}
          island={i}
          onChoose={() => setMapOpen(true)}
        />
        <p className="pb-3 text-xs text-white/35">Weather data by Open-Meteo.com</p>
      </Dropdown>
      {mapOpen && (
        <Suspense>
          <MapDialog
            onClose={() => setMapOpen(false)}
            onPick={({ lat, lon, place }) => {
              setMapOpen(false);
              ctx.updateIsland({ weatherLat: lat, weatherLon: lon, weatherPlace: place });
            }}
          />
        </Suspense>
      )}
    </>
  );
}
