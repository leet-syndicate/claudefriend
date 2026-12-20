// Run: node --test plugin/scripts
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fromTool, fromHook, fromStatus } from "./bridge.mjs";
import { pickAnim, weatherFromWmo, WEATHER } from "./pick.mjs";

const bash = (command, now) => fromTool("Bash", { command }, now)?.anim;
const ANIMS = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../assets/Anims",
);

test("shell commands map to animations", () => {
  assert.equal(bash("gh pr create --title x"), "git/git_pr.gif");
  assert.equal(bash("git add . && git commit -m 'git push later'"), "git/git_commit.gif");
  assert.equal(bash("git push origin main"), "git/git_push.gif");
  assert.equal(bash("git log --oneline"), "git/git_dig.gif");
  assert.equal(bash("pnpm test"), "working/testing.gif");
  assert.equal(bash("cargo clippy"), "dev_work/lint.gif");
  assert.equal(bash("pnpm tauri build"), "build/build.gif");
  assert.equal(bash("ls"), "tools/bash.gif");
  assert.equal(
    bash("vercel deploy", new Date("2026-11-13T12:00:00")),
    "special/friday_deploy.gif",
  );
});

test("file tools", () => {
  assert.equal(
    fromTool("Read", { file_path: "C:\\x\\README.md" }).anim,
    "docs/docs_read.gif",
  );
  assert.equal(
    fromTool("Write", { file_path: "/u/.claude/memory/a.md" }).anim,
    "docs/memory_write.gif",
  );
  assert.equal(fromTool("Edit", { file_path: "a.ts" }).anim, "working/writing.gif");
});

test("hook events", () => {
  assert.equal(
    fromHook(
      {
        hook_event_name: "PostToolUse",
        tool_name: "Bash",
        tool_input: { command: "pnpm test" },
      },
      {},
    ).anim,
    "special/celebrate.gif",
  );
  assert.equal(
    fromHook(
      {
        hook_event_name: "PostToolUseFailure",
        tool_name: "Bash",
        tool_input: { command: "ls" },
      },
      {},
    ).anim,
    "problems/tool_failure.gif",
  );
  const lim = { status: { limits: { fiveHour: 100, sevenDay: 40 } } };
  assert.equal(
    fromHook({ hook_event_name: "StopFailure", error: "rate_limit" }, lim).anim,
    "limits/limit_5h.gif",
  );
  assert.equal(
    fromHook(
      { hook_event_name: "StopFailure", error: "rate_limit" },
      { status: { limits: { fiveHour: 100, sevenDay: 100 } } },
    ).anim,
    "limits/limit_7d.gif",
  );
});

test("status line detects effort change and limits", () => {
  const first = fromStatus(
    { effort: { level: "high" }, rate_limits: { five_hour: { used_percentage: 100 } } },
    {},
  );
  assert.equal(first.status.anims.limit, "limits/limit_5h.gif");
  assert.equal(
    fromStatus({ effort: { level: "max" } }, first).activity.anim,
    "effort/effort_max.gif",
  );
});

test("remaining hook-detectable animations", () => {
  const h = (e, x = {}) => fromHook({ hook_event_name: e, ...x }, {})?.anim;
  assert.equal(bash("gdb ./a.out"), "dev_work/debug.gif");
  assert.equal(
    fromTool("Bash", { command: "pnpm dev", run_in_background: true }).anim,
    "agents/agent_backgroundtask.gif",
  );
  assert.equal(fromTool("Task", {}).anim, "agents/agent_handoff.gif");
  assert.equal(fromTool("CronCreate", {}).anim, "tools/scheduled_task.gif");
  assert.equal(h("PreCompact", { trigger: "auto" }), "context/context_autocompact.gif");
  assert.equal(
    h("UserPromptSubmit", { prompt: "look [Image #1]" }),
    "multimodal/paste_image.gif",
  );
  assert.equal(h("UserPromptSubmit", { voice: true }), "multimodal/voice_input.gif");
  assert.equal(
    h("StopFailure", {
      error: "unknown",
      message: "getaddrinfo ENOTFOUND api.anthropic.com",
    }),
    "problems/offline.gif",
  );
  assert.equal(h("StopFailure", { error: "authentication_failed" }), "session/login.gif");
  assert.equal(
    h("PostToolUseFailure", {
      tool_name: "Bash",
      tool_input: { command: "git merge x" },
      error: "CONFLICT (content): Merge conflict in a.txt",
    }),
    "dev_work/merge_conflict.gif",
  );
  assert.equal(
    h("PostToolUseFailure", {
      tool_name: "Bash",
      tool_input: { command: "git merge x" },
      error: "Exit code 1",
    }),
    "dev_work/merge_conflict.gif",
  );
  assert.equal(
    h("PostToolUseFailure", {
      tool_name: "Bash",
      tool_input: { command: "git merge x" },
      error: "Exit code 128",
    }),
    "problems/tool_failure.gif",
  );
  assert.equal(fromStatus({ fast_mode: true }, {}).activity.anim, "modes/mode_fast.gif");
});

test("pickAnim priority and idle rules", () => {
  const noon = new Date("2026-12-19T12:00:00").getTime();
  const night = new Date("2026-12-19T02:00:00").getTime();
  const live = {
    activity: { anim: "git/git_pr.gif", until: noon + 1000, event: "tool" },
    status: { anims: { limit: "limits/limit_5h.gif" } },
  };
  assert.equal(pickAnim(live, noon).anim, "git/git_pr.gif"); // event beats limit
  assert.equal(
    pickAnim({ ...live, activity: { ...live.activity, until: noon - 1 } }, noon).anim,
    "limits/limit_5h.gif",
  );
  assert.equal(
    pickAnim({ ambient: "agents/agent_run.gif" }, noon).anim,
    "agents/agent_run.gif",
  );
  assert.equal(
    pickAnim({ updatedAt: noon - 11 * 60_000 }, noon).anim,
    "idle/idle_sleep.gif",
  );
  assert.equal(
    pickAnim({ updatedAt: night - 11 * 60_000 }, night).anim,
    "idle/idle_yawn.gif",
  );
  assert.equal(pickAnim({}, noon, { firstReveal: true }).anim, "misc/hello.gif");
  assert.equal(
    pickAnim({}, noon, { weather: WEATHER.rain, rng: () => 0.01 }).anim,
    "weather/rain.gif",
  );
  assert.notEqual(
    pickAnim({}, noon, { weather: WEATHER.rain, rng: () => 0.9 }).anim,
    "weather/rain.gif",
  );
  for (let n = 0; n < 200; n++)
    assert.notEqual(
      pickAnim({}, noon, { previous: "idle/idle.gif" }).anim,
      "idle/idle.gif",
    );
  assert.equal(weatherFromWmo(63), "weather/rain.gif");
  assert.equal(weatherFromWmo(0), "weather/sunny.gif");
});

// Anything in assets/Anims that no code references is unsupported.
test("every GIF in assets/Anims is reachable, and every referenced GIF exists", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const src = ["bridge.mjs", "pick.mjs"]
    .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
    .join("\n");
  const referenced = new Set(src.match(/\b[a-z_]+\/(?:other_idle\/)?[a-z_0-9]+\.gif\b/g));
  const onDisk = fs
    .readdirSync(ANIMS, { recursive: true })
    .filter((f) => f.replaceAll("\\", "/").endsWith("/full.gif"))
    .map((f) => f.replaceAll("\\", "/").replace(/\/full\.gif$/, ".gif"));
  for (const f of referenced)
    assert.ok(onDisk.includes(f), `referenced but missing: ${f}`);
  const unsupported = onDisk.filter((f) => !referenced.has(f));
  assert.deepEqual(unsupported, []);
});

// Real status-line payload captured from Claude Code 2.1.353 (paths and ids scrubbed). Values we cannot reach on a
// normal account (limit hit, fast mode) are flipped on this real shape.
test("real status payload shape drives limits, fast mode, effort and context", () => {
  const real = JSON.parse(
    fs.readFileSync(
      path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        "fixtures/status-payload.json",
      ),
      "utf8",
    ),
  );
  const withLimits = (five, seven) => ({
    ...real,
    rate_limits: {
      five_hour: { ...real.rate_limits.five_hour, used_percentage: five },
      seven_day: { ...real.rate_limits.seven_day, used_percentage: seven },
    },
  });
  assert.equal(
    fromStatus(withLimits(100, 10), {}).status.anims.limit,
    "limits/limit_5h.gif",
  );
  assert.equal(
    fromStatus(withLimits(10, 100), {}).status.anims.limit,
    "limits/limit_7d.gif",
  );
  assert.equal(fromStatus(withLimits(10, 10), {}).status.anims.limit, null);
  const before = fromStatus(real, {});
  assert.equal(
    fromStatus({ ...real, fast_mode: true }, before).activity.anim,
    "modes/mode_fast.gif",
  );
  assert.equal(before.status.anims.effort, "effort/effort_max.gif");
  const ctx = (p) =>
    fromStatus({ ...real, context_window: { used_percentage: p } }, {}).status.anims
      .context;
  assert.deepEqual([5, 25, 50, 75, 95].map(ctx), [
    "context/context_empty.gif",
    "context/context_quarter.gif",
    "context/context_half.gif",
    "context/context_threequarters.gif",
    "context/context_full.gif",
  ]);
});
