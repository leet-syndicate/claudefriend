// Starts Claude Code with this checkout's bridge plugin and status line, for testing the island
// while `pnpm tauri dev` runs. Nothing is installed or saved: both are passed for this session only.
//   pnpm dev:claude [extra claude args]
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const bridge = resolve("plugin/scripts/bridge.mjs");
const settings = { statusLine: { type: "command", command: `node "${bridge}"` } };
const result = spawnSync(
  "claude",
  [
    "--plugin-dir",
    resolve("plugin"),
    "--settings",
    JSON.stringify(settings),
    ...process.argv.slice(2),
  ],
  { stdio: "inherit", shell: true },
);
process.exit(result.status ?? 1);
