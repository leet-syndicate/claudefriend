import { invoke } from "@tauri-apps/api/core";
import { useEffect, useRef } from "react";
import { weatherFromWmo } from "../../../plugin/scripts/pick.mjs";

/** The weather GIF for right now, or nothing while weather is off. Rust caches the request. */
export function useWeather() {
  const gif = useRef<string>(undefined);

  useEffect(() => {
    const poll = () => {
      invoke<number | null>("get_weather")
        .then((code) => {
          gif.current = code === null ? undefined : weatherFromWmo(code);
        })
        .catch((e: unknown) => console.debug("weather", e));
    };
    poll();
    const id = window.setInterval(poll, 60_000);
    return () => window.clearInterval(id);
  }, []);

  return gif;
}
