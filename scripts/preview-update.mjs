// Starts the app in dev mode pretending an update is available, to see the "!" on the cog
// and the About section without a real release.
import { spawn } from "node:child_process";

const child = spawn("pnpm", ["tauri", "dev"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, VITE_FAKE_UPDATE: "1" },
});
child.on("exit", (code) => process.exit(code ?? 0));
