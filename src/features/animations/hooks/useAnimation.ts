import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState, type RefObject } from "react";
import { pickAnim, type SessionState } from "../../../../plugin/scripts/pick.mjs";
import { useWeather } from "../../weather/useWeather";
import { preload } from "../clips";
import { useAnimator, type Frame } from "./useAnimator";

const POLL_MS = 1000;
const STALE_MS = 30 * 60_000; // a session that went quiet this long no longer counts as busy
const IDLE_WHY = new Set(["idle", "inactive", "weather"]);

interface Picker {
  idle?: { anim: string; until: number };
  last: number;
}

/**
 * Which animation should show now. Events and "Claude is working" win over everything; idle
 * rotation only runs when Claude is idle, and an idle pick is kept (and paused) across events
 * so the island returns to the same idle animation afterwards.
 */
function choose(
  state: SessionState | null,
  now: number,
  picker: Picker,
  music: boolean,
  weather: string | undefined,
) {
  const stale = state?.updatedAt !== undefined && now - state.updatedAt > STALE_MS;
  const session = stale ? { updatedAt: state?.updatedAt } : (state ?? {});
  const result = pickAnim(session, now, {
    previous: picker.idle?.anim,
    mediaPlaying: music,
    weather,
    // The default (1 in 20) is so rare it looks broken.
    weatherChance: 0.3,
  });
  const elapsed = now - picker.last;
  picker.last = now;
  if (IDLE_WHY.has(result.why)) {
    if (!picker.idle || now >= picker.idle.until) {
      picker.idle = { anim: result.anim, until: now + result.holdMs };
    }
    return picker.idle.anim;
  }
  if (picker.idle) picker.idle.until += elapsed;
  return result.anim;
}

/** Polls what Claude Code is doing (via the bridge plugin) and plays the matching animation. */
export function useAnimation(
  enabled: boolean,
  mediaPlaying: RefObject<boolean>,
): Frame | undefined {
  const [wanted, setWanted] = useState<string>();
  const weather = useWeather();

  useEffect(() => {
    // Runs while the island is collapsed too: the GIF is already chosen and decoded when it opens.
    let cancelled = false;
    const picker: Picker = { last: Date.now() };
    const poll = () => {
      invoke<SessionState | null>("get_activity")
        .catch(() => null)
        .then((state) => {
          if (cancelled) return;
          const anim = choose(
            state,
            Date.now(),
            picker,
            mediaPlaying.current,
            weather.current,
          );
          const id = anim.replace(/\.gif$/, "");
          preload(id);
          setWanted((previous) => {
            if (previous !== id) console.debug("[anim] wanted:", previous, "->", id);
            return id;
          });
        });
    };
    poll();
    const id = window.setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [mediaPlaying, weather]);

  return useAnimator(wanted, enabled);
}
