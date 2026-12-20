// Writes src/features/animations/manifest.json: how long each chopped GIF piece plays, so the
// player knows when to switch. Re-run after adding or changing anything in assets/Anims:
//   pnpm anims:manifest
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = "assets/Anims";

/** Total play time of one run through a GIF, in ms (browsers treat 0/10 ms delays as 100 ms). */
function gifDuration(buf) {
  let pos = 13 + (buf[10] & 0x80 ? 3 * (2 << (buf[10] & 7)) : 0);
  let delay = 10;
  let total = 0;
  const skipBlocks = () => {
    while (buf[pos] !== 0) pos += buf[pos] + 1;
    pos++;
  };
  while (pos < buf.length && buf[pos] !== 0x3b) {
    if (buf[pos] === 0x21) {
      if (buf[pos + 1] === 0xf9)
        delay = buf.readUInt16LE(pos + 4) <= 1 ? 10 : buf.readUInt16LE(pos + 4);
      pos += 2;
      skipBlocks();
    } else if (buf[pos] === 0x2c) {
      const flags = buf[pos + 9];
      pos += 10 + (flags & 0x80 ? 3 * (2 << (flags & 7)) : 0) + 1;
      skipBlocks();
      total += delay * 10;
    } else throw new Error("bad GIF");
  }
  return total;
}

const manifest = {};
for (const file of readdirSync(root, { recursive: true })) {
  const path = file.replaceAll("\\", "/");
  const m = path.match(/^(.+)\/(enter|exit|loop(?:-\d+)?)\.gif$/);
  if (!m) continue;
  const [, id, piece] = m;
  const entry = (manifest[id] ??= { enter: 0, exit: 0, loops: [] });
  const ms = gifDuration(readFileSync(join(root, path)));
  if (piece === "enter" || piece === "exit") entry[piece] = ms;
  else entry.loops.push({ file: piece, ms });
}
for (const entry of Object.values(manifest))
  entry.loops.sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true }));
writeFileSync(
  "src/features/animations/manifest.json",
  JSON.stringify(manifest, null, 1) + "\n",
);
console.log(
  Object.keys(manifest).length,
  "animations in",
  relative(".", "src/features/animations/manifest.json"),
);
