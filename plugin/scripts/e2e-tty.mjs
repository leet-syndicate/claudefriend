// Interactive end-to-end check through a pseudo-terminal: the only way to make Claude Code run the status line,
// press Esc, answer AskUserQuestion, etc. Needs node-pty: `npm i --no-save node-pty` (or set CF_PTY to a dir that has it).
// Usage: node plugin/scripts/e2e-tty.mjs   (spends tokens; ~3-5 min)
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pty = createRequire(path.join(process.env.CF_PTY ?? root, "x.js"))("node-pty");
// `/effort` saves a default into the user settings file; undo just those keys afterwards. The model default is handled by
// switching back with `/model` at the end (restoring the whole file would undo that).
const userSettings = path.join(
  process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), ".claude"),
  "settings.json",
);
const readSettings = () =>
  fs.existsSync(userSettings) ? JSON.parse(fs.readFileSync(userSettings, "utf8")) : {};
const before = readSettings();
const restoreSettings = () => {
  const now = readSettings();
  for (const k of ["effortLevel", "modelSettings"]) {
    if (before[k] === undefined) Reflect.deleteProperty(now, k);
    else now[k] = before[k];
  }
  fs.writeFileSync(userSettings, JSON.stringify(now, null, 2) + "\n");
};
process.on("exit", restoreSettings);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cf-tty-"));
const work = path.join(tmp, "work");
fs.mkdirSync(path.join(work, "memory"), { recursive: true });
fs.writeFileSync(path.join(work, "README.md"), "x");
for (const a of [
  ["init", "-q", "-b", "main"],
  ["add", "."],
  ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "init"],
])
  spawnSync("git", a, { cwd: work }); // EnterWorktree needs a repo
const log = path.join(tmp, "trace.jsonl");
const bridge = path.join(root, "plugin/scripts/bridge.mjs").replaceAll("\\", "/");
const settings = JSON.stringify({
  statusLine: { type: "command", command: `node "${bridge}"` },
});

// node-pty on Windows needs the absolute exe path.
const claudeBin =
  process.env.CLAUDE_BIN ??
  spawnSync(process.platform === "win32" ? "where" : "which", ["claude"], {
    encoding: "utf8",
  })
    .stdout.split(/\r?\n/)[0]
    .trim();
const term = pty.spawn(
  claudeBin,
  [
    "--plugin-dir",
    path.join(root, "plugin"),
    "--settings",
    settings,
    "--allowedTools",
    "Bash Read",
  ],
  {
    name: "xterm-256color",
    cols: 140,
    rows: 40,
    cwd: work,
    env: {
      ...process.env,
      CLAUDEFRIEND_DIR: path.join(tmp, "sessions"),
      CLAUDEFRIEND_LOG: log,
      CLAUDEFRIEND_DUMP: path.join(tmp, "payloads.jsonl"),
    },
  },
);
let screen = "";
let exited;
term.onData((d) => (screen += d));
term.onExit((e) => (exited = e));
/* eslint-disable no-control-regex -- stripping terminal escape codes */
const plain = (t) =>
  t
    .replace(/\x1b\][^\x07]*\x07/g, "")
    .replace(/\x1b\[[0-9;?<>=]*[ -/]*[@-~]/g, "")
    .replace(/\r/g, "");
/* eslint-enable no-control-regex */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (s) => term.write(s);
const submit = async (text) => {
  send(text);
  await sleep(400);
  send("\r");
}; // paste then Enter, as a human would

for (let n = 1; n <= 16; n++)
  fs.writeFileSync(
    path.join(work, `big${n}.txt`),
    Array.from({ length: 2100 }, () => Math.random().toString(36).slice(2, 32)).join(" "),
  );
const read = (n) => ({
  send: `Use the Read tool on big${n}.txt, then reply with the single word ok.`,
  wait: 30_000,
});
const steps = process.env.CF_STEPS
  ? JSON.parse(process.env.CF_STEPS)
  : [
      { send: "Reply with the single word ok.", wait: 12_000 },
      ...["low", "medium", "high", "xhigh", "max"].map((l) => ({
        send: `/effort ${l}`,
        wait: 5000,
      })),
      { send: "/model haiku", wait: 5000 },
      { send: "Run `cd memory` using the Bash tool, then reply ok.", wait: 20_000 },
      {
        send: "Ask me one question using the AskUserQuestion tool and wait for my answer.",
        wait: 25_000,
      },
      { key: "\r", wait: 15_000 },
      {
        send: "Use the EnterWorktree tool to create a worktree named cf-test, then reply ok.",
        wait: 25_000,
      },
      ...Array.from({ length: 16 }, (_, n) => read(n + 1)),
    ];
await sleep(6000);
if (/trust/i.test(screen)) {
  await sleep(2000);
  if (process.env.CF_DEBUG) console.log(plain(screen).slice(-600));
  send("\x1b[B");
  await sleep(400);
  send("\r");
  await sleep(4000);
  if (process.env.CF_DEBUG)
    console.log("after trust:", exited ?? "running", plain(screen).slice(-300));
}
fs.writeFileSync(path.join(tmp, "screen0.txt"), screen);
// `/model` saves the choice as the account default, which restoring settings.json does not undo: switch back at the end.
const startModel = () => {
  try {
    return JSON.parse(
      fs.readFileSync(path.join(tmp, "payloads.jsonl"), "utf8").split("\n")[0],
    ).model?.id;
  } catch {
    /* no payload yet */
  }
};
try {
  for (const st of steps) {
    screen = "";
    if (st.key) send(st.key);
    else await submit(st.send);
    await sleep(st.wait ?? 20_000);
    console.log(
      `-- ${JSON.stringify(st.send ?? st.key)}: screen tail${exited ? ` (claude EXITED ${exited.exitCode})` : ""}:\n${plain(screen).slice(-500)}`,
    );
  }
} finally {
  const m = startModel();
  if (m && !exited) {
    screen = "";
    await submit(`/model ${m}`);
    await sleep(5000);
    console.log(`model default restored to ${m}`);
  }
}
try {
  term.kill();
} catch {
  /* node-pty on Windows throws if the child already exited */
}
await sleep(1500);
const events = fs.existsSync(log)
  ? fs
      .readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l))
  : [];
for (const e of events)
  console.log(
    `${e.hook.padEnd(18)} ${String(e.tool ?? "").padEnd(8)} ${e.anim ?? "-"} ${e.event ?? ""}`,
  );
const seen = new Set(events.flatMap((e) => [e.anim, e.ambient]).filter(Boolean));
const sd = path.join(tmp, "sessions");
for (const f of fs.existsSync(sd) ? fs.readdirSync(sd) : []) {
  const st = JSON.parse(fs.readFileSync(path.join(sd, f), "utf8")).status?.anims ?? {};
  for (const a of Object.values(st)) if (a) seen.add(a); // persistent status GIFs (effort/context/limit/fast)
}
console.log("\nseen:", [...seen].sort().join(" "));
const seenFile = path.join(root, "plugin/scripts/.e2e-seen.json");
const prev = fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, "utf8")) : {};
for (const a of seen) prev[a] ??= "interactive";
fs.writeFileSync(seenFile, JSON.stringify(prev, null, 1));
const allSteps = !process.env.CF_STEPS;
const want = ["low", "medium", "high", "xhigh", "max"]
  .map((e) => `effort/effort_${e}.gif`)
  .concat([
    "modes/mode_switch.gif",
    "context/context_quarter.gif",
    "context/context_half.gif",
    "context/context_threequarters.gif",
    "context/context_full.gif",
    "working/ask.gif",
  ]);
const missing = allSteps ? want.filter((a) => !seen.has(a)) : [];
console.log(
  missing.length
    ? `FAIL missing: ${missing.join(", ")}`
    : allSteps
      ? "PASS interactive"
      : "(partial steps, no assertions)",
);
process.exitCode = missing.length ? 1 : 0;
const pl = path.join(tmp, "payloads.jsonl");
if (fs.existsSync(pl)) {
  console.log(
    "payloads (model/effort/ctx%):",
    fs
      .readFileSync(pl, "utf8")
      .trim()
      .split("\n")
      .map((l) => {
        const j = JSON.parse(l);
        return `${j.model?.id}/${j.effort?.level}/${j.context_window?.used_percentage}`;
      })
      .join(" "),
  );
  const last = fs.readFileSync(pl, "utf8").trim().split("\n").at(-1);
  fs.writeFileSync(path.join(root, "plugin/scripts/.last-status-payload.json"), last);
  console.log("status payload keys:", Object.keys(JSON.parse(last)).join(" "));
}
console.log(`tmp: ${tmp}`);
