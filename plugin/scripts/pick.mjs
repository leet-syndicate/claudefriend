// Decides which GIF to show right now. Pure function of the bridge's state file + a few app inputs,
// so the island (or a test) can call it every second. Priority follows assets/Anims/gif_map.txt:
// live event > confirmed limit > ambient (agents/busy) > idle rotation (sleep/yawn/night owl/weather/music).

export const WEATHER = {
  sunny: "weather/sunny.gif",
  partly_cloudy: "weather/partly_cloudy.gif",
  cloudy: "weather/cloudy.gif",
  rain: "weather/rain.gif",
  snow: "weather/snow.gif",
  thunder: "weather/thunder.gif",
  hurricane: "weather/hurricane.gif",
};

/** Open-Meteo / WMO weathercode -> weather GIF. Hurricane is never inferred from a code. */
export function weatherFromWmo(code) {
  if (code <= 1) return WEATHER.sunny;
  if (code === 2) return WEATHER.partly_cloudy;
  if (code === 3 || code === 45 || code === 48) return WEATHER.cloudy;
  if (code >= 95) return WEATHER.thunder;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return WEATHER.snow;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return WEATHER.rain;
}

// [gif, weight]. Common ones first; music GIFs get `mediaPlaying` boost.
const IDLE = [
  ["idle/idle.gif", 3],
  ["idle/idle_look.gif", 3],
  ["idle/idle_book.gif", 2],
  ["idle/idle_coffee.gif", 2],
  ["idle/idle_walk.gif", 2],
  ["idle/idle_juggle.gif", 2],
  ["idle/idle_chat.gif", 1.5],
  ["idle/idle_fall.gif", 0.7],
  ["idle/idle_heart.gif", 0.4],
  ["idle/idle_swag.gif", 0.4],
];
const MUSIC = [
  "idle/other_idle/disco.gif",
  "idle/other_idle/dj.gif",
  "idle/other_idle/radio.gif",
];
const SLEEP_AFTER = 10 * 60_000;

/**
 * @param state parsed session file ({activity, ambient, status, updatedAt})
 * @param o { rng, previous, mediaPlaying, firstReveal, updateAvailable, weather (gif path), weatherChance,
 *            persistent: "effort"|"context"|null }
 * @returns {{anim: string, why: string, holdMs: number}} holdMs = minimum dwell before asking again
 */
export function pickAnim(state = {}, now = Date.now(), o = {}) {
  const rng = o.rng ?? Math.random;
  const a = state.activity;
  if (a?.anim && now < a.until)
    return { anim: a.anim, why: a.event, holdMs: Math.max(500, a.until - now) };
  const st = state.status?.anims ?? {};
  if (st.limit) return { anim: st.limit, why: "limit", holdMs: 30_000 };
  if (state.ambient) return { anim: state.ambient, why: "ambient", holdMs: 2000 };
  if (o.persistent && st[o.persistent])
    return { anim: st[o.persistent], why: "persistent", holdMs: 30_000 };

  if (o.firstReveal) return { anim: "misc/hello.gif", why: "hello", holdMs: 4000 };
  const hold = () => 20_000 + rng() * 25_000;
  const hour = new Date(now).getHours();
  const late = hour >= 23 || hour < 5;
  if (state.updatedAt && now - state.updatedAt > SLEEP_AFTER) {
    return {
      anim: late ? "idle/idle_yawn.gif" : "idle/idle_sleep.gif",
      why: "inactive",
      holdMs: hold(),
    };
  }
  if (o.weather && rng() < (o.weatherChance ?? 0.05))
    return { anim: o.weather, why: "weather", holdMs: hold() };

  const pool = IDLE.map(([g, w]) => [g, w]);
  for (const g of MUSIC) pool.push([g, o.mediaPlaying ? 2 : 0.3]);
  if (late) pool.push(["misc/night_owl.gif", 3], ["idle/idle_yawn.gif", 1.5]);
  if (o.updateAvailable) pool.push(["session/update_available.gif", 1]);
  const choices = pool.filter(([g]) => g !== o.previous);
  let roll = rng() * choices.reduce((s, [, w]) => s + w, 0);
  for (const [g, w] of choices)
    if ((roll -= w) < 0) return { anim: g, why: "idle", holdMs: hold() };
  return { anim: choices.at(-1)[0], why: "idle", holdMs: hold() };
}
