// Combined verdict: how many GIFs in assets/Anims work, and how each was confirmed.
// Run e2e.mjs and e2e-tty.mjs first (they record what fired in .e2e-seen.json). Free to run: no tokens.
//   real        fired in a real Claude Code session (headless or interactive)
//   replayed    real status payload with one value flipped (limit hit, fast mode): the fields are confirmed real, the value just can't be reached on this account
//   app-side    idle, weather, hello... chosen by pick.mjs, never by Claude
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fromStatus } from "./bridge.mjs";
import { pickAnim, WEATHER } from "./pick.mjs";

const dir = path.dirname(fileURLToPath(import.meta.url));
const all = fs
  .readdirSync(path.join(dir, "../../assets/Anims"), { recursive: true })
  .filter((f) => f.replaceAll("\\", "/").endsWith("/full.gif"))
  .map((f) => f.replaceAll("\\", "/").replace(/\/full\.gif$/, ".gif"));
const seenFile = path.join(dir, ".e2e-seen.json");
const real = new Set(
  Object.keys(
    fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, "utf8")) : {},
  ),
);

const payload = JSON.parse(
  fs.readFileSync(path.join(dir, "fixtures/status-payload.json"), "utf8"),
);
const lim = (five, seven) => ({
  ...payload,
  rate_limits: {
    five_hour: { ...payload.rate_limits.five_hour, used_percentage: five },
    seven_day: { ...payload.rate_limits.seven_day, used_percentage: seven },
  },
});
const replayed = new Set(
  [
    fromStatus(lim(100, 1), {}).status.anims.limit,
    fromStatus(lim(1, 100), {}).status.anims.limit,
    fromStatus({ ...payload, fast_mode: true }, fromStatus(payload, {})).activity?.anim,
  ].filter(Boolean),
);

const appSide = new Set();
const day = new Date("2026-12-19T12:00:00").getTime(),
  night = new Date("2026-12-19T02:00:00").getTime();
for (let r = 0; r < 1; r += 0.004)
  for (const t of [day, night]) {
    for (const o of [
      {},
      { mediaPlaying: true },
      { updateAvailable: true },
      { firstReveal: true },
      ...Object.values(WEATHER).map((weather) => ({ weather })),
    ]) {
      appSide.add(pickAnim({ updatedAt: t }, t, { ...o, rng: () => r }).anim);
      appSide.add(
        pickAnim({ updatedAt: t - 11 * 60_000 }, t, { ...o, rng: () => r }).anim,
      );
    }
  }

const inReal = all.filter((a) => real.has(a));
const inReplay = all.filter((a) => !real.has(a) && replayed.has(a));
const inApp = all.filter((a) => !real.has(a) && !replayed.has(a) && appSide.has(a));
const rest = all.filter((a) => !real.has(a) && !replayed.has(a) && !appSide.has(a));
console.log(`${all.length} GIFs in assets/Anims`);
console.log(`  ${inReal.length} fired in a real Claude Code session`);
console.log(
  `  ${inReplay.length} replayed on a real status payload: ${inReplay.join(" ")}`,
);
console.log(`  ${inApp.length} app-side via pickAnim (idle/weather/hello...)`);
console.log(`  ${rest.length} not verified: ${rest.join(" ")}`);
