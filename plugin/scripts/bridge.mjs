#!/usr/bin/env node
// ClaudeFriend bridge. One script, two roles:
//  - hook (stdin has hook_event_name): maps the event to an animation, held until `activity.until`.
//  - status line (no hook_event_name): records effort / context / 5h+7d limits / model, prints a line.
// State goes to <claude config dir>/claudefriend/sessions/<session_id>.json. The app picks the
// newest `updatedAt`; `anim` paths are relative to assets/Anims. Last writer wins; parallel hooks
// can clobber each other (shortcut: no file lock, fine for animations).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const DIR =
  process.env.CLAUDEFRIEND_DIR ?? // test override
  path.join(
    process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), ".claude"),
    "claudefriend",
    "sessions",
  );
// Opt-in append-only trace of every hook/status event, used by e2e.mjs to verify the plugin fires.
function trace(entry) {
  if (process.env.CLAUDEFRIEND_LOG)
    fs.appendFileSync(process.env.CLAUDEFRIEND_LOG, JSON.stringify(entry) + "\n");
}
const SHORT = 3000; // ms an event animation stays up
const TOOL_MAX = 120_000; // safety cap if a PostToolUse never arrives
const WAIT = 600_000; // permission / question stay until resolved

// First match wins, so specific rules go first.
const BASH_RULES = [
  [
    /\b(gdb|lldb|pdb|dlv|rust-gdb)\b|--inspect(-brk)?\b|\bnode\s+inspect\b/,
    "dev_work/debug.gif",
    "debugger",
  ],
  [/\bgh\s+pr\b/, "git/git_pr.gif", "pull request"],
  [/\bgit\s+push\b/, "git/git_push.gif", "git push"],
  [/\bgit\s+commit\b/, "git/git_commit.gif", "git commit"],
  [/\bgit\b/, "git/git_dig.gif", "git"],
  [/\b(docker|podman|buildah)\b/, "build/container.gif", "container"],
  [
    /\bdeploy\b|\b(vercel|netlify|wrangler|flyctl|firebase|kubectl|helm|terraform)\s+(\S+\s+)?(deploy|apply|publish|install|upgrade)\b/,
    "build/deploy.gif",
    "deploy",
  ],
  [
    /\b(vitest|jest|pytest|mocha|playwright|cypress|ctest)\b|\b(npm|pnpm|yarn|bun)\s+(run\s+)?test\b|\b(cargo|go|dotnet|mvn|gradle)\s+test\b/,
    "working/testing.gif",
    "tests",
  ],
  [
    /\b(npm|pnpm|yarn)\s+audit\b|\b(cargo\s+audit|gitleaks|trivy|semgrep|snyk|bandit|pip-audit)\b/,
    "dev_work/security.gif",
    "security scan",
  ],
  [
    /\b(eslint|prettier|ruff|biome|clippy|flake8|pylint|stylelint)\b|\bcargo\s+fmt\b|\b(npm|pnpm|yarn)\s+(run\s+)?(lint|format|check)\b/,
    "dev_work/lint.gif",
    "lint",
  ],
  [/\bbench(mark)?\b|\bhyperfine\b/, "dev_work/benchmark.gif", "benchmark"],
  [
    /\b(npm|pnpm|yarn|bun)\s+(run\s+)?[\w:]*build\b|\bcargo\s+(build|check)\b|\btsc\b|\b(vite|webpack|esbuild|rollup|tauri)\s+build\b|\b(msbuild|cmake|make)\b|\bdotnet\s+build\b/,
    "build/build.gif",
    "build",
  ],
  [
    /\b(curl|wget|Invoke-WebRequest|Invoke-RestMethod|iwr|irm|httpie)\b/i,
    "dev_work/api_request.gif",
    "API request",
  ],
];

const FILE_RULES = [
  [/\.(xlsx?|csv)$/i, "multimodal/excel.gif"],
  [/\.pdf$/i, "multimodal/pdf.gif"],
  [/\.pptx?$/i, "multimodal/powerpoint.gif"],
  [/screenshot[^/]*\.(png|jpe?g|webp)$/i, "multimodal/screenshot.gif"],
];
const MODE_ANIM = {
  default: "modes/mode_default.gif",
  acceptEdits: "modes/mode_edit.gif",
  plan: "modes/mode_plan.gif",
  auto: "modes/mode_auto.gif",
};
const TOOL_ANIM = {
  WebSearch: ["tools/search.gif", "web search"],
  WebFetch: ["tools/web_fetch.gif", "web fetch"],
  Skill: ["tools/skills.gif", "skill"],
  Task: ["agents/agent_handoff.gif", "hand off to sub-agent"],
  Agent: ["agents/agent_handoff.gif", "hand off to sub-agent"],
  CronCreate: ["tools/scheduled_task.gif", "scheduled task"],
  CronDelete: ["tools/scheduled_task.gif", "scheduled task"],
  CronList: ["tools/scheduled_task.gif", "scheduled task"],
  ScheduleWakeup: ["tools/scheduled_task.gif", "scheduled task"],
  RemoteTrigger: ["tools/scheduled_task.gif", "scheduled task"],
  AskUserQuestion: ["working/ask.gif", "question"],
  Glob: ["working/reading.gif", "searching files"],
  Grep: ["working/reading.gif", "searching files"],
};
const READ = new Set(["Read", "NotebookRead"]);
const WRITE = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const SHELL = new Set(["Bash", "PowerShell"]);
const TODO = /^(Todo|Task)(Write|Create|Update)$/;

/** Animation for a tool call, or undefined. `now` only matters for Friday-the-13th deploys. */
export function fromTool(name = "", input = {}, now = new Date()) {
  if (input.run_in_background)
    return { anim: "agents/agent_backgroundtask.gif", detail: `background: ${name}` };
  if (SHELL.has(name)) {
    const cmd = String(input.command ?? "");
    const bare = cmd.replace(/"[^"]*"|'[^']*'/g, '""'); // commit messages must not trigger rules
    const hit = BASH_RULES.find(([re]) => re.test(bare));
    let [, anim, label] = hit ?? [0, "tools/bash.gif", "shell"];
    if (anim === "build/deploy.gif" && now.getDay() === 5 && now.getDate() === 13) {
      anim = "special/friday_deploy.gif";
    }
    return { anim, detail: `${label}: ${cmd.slice(0, 80)}` };
  }
  if (READ.has(name) || WRITE.has(name)) {
    const file = String(input.file_path ?? input.notebook_path ?? "").replaceAll(
      "\\",
      "/",
    );
    const writing = WRITE.has(name);
    let anim = writing ? "working/writing.gif" : "working/reading.gif";
    if (writing && /(^|\/)memory\/|MEMORY\.md$/.test(file))
      anim = "docs/memory_write.gif";
    else if (!writing && /(^|\/)README[^/]*$|(^|\/)docs?\/[^/]+\.md$/i.test(file))
      anim = "docs/docs_read.gif";
    else anim = FILE_RULES.find(([re]) => re.test(file))?.[1] ?? anim;
    return { anim, detail: `${writing ? "edit" : "read"}: ${path.basename(file)}` };
  }
  if (TODO.test(name)) return { anim: "working/todo_list.gif", detail: "todo list" };
  if (name.startsWith("mcp__")) return { anim: "tools/tools.gif", detail: name };
  const t = TOOL_ANIM[name];
  return t && { anim: t[0], detail: t[1] };
}

const EFFORT_ANIM = {
  low: "effort/effort_low.gif",
  medium: "effort/effort_medium.gif",
  high: "effort/effort_high.gif",
  xhigh: "effort/effort_xhigh.gif",
  max: "effort/effort_max.gif",
};
const effortAnim = (l) => EFFORT_ANIM[l] ?? null;
const contextBucket = (p) =>
  p < 12.5 ? 0 : p < 37.5 ? 1 : p < 62.5 ? 2 : p < 87.5 ? 3 : 4;
const CONTEXT_ANIMS = [
  "context/context_empty.gif",
  "context/context_quarter.gif",
  "context/context_half.gif",
  "context/context_threequarters.gif",
  "context/context_full.gif",
];

function act(anim, event, detail, ms, now) {
  return { anim, event, detail, at: now, until: now + ms };
}

/** Hook payload + previous state -> next activity (undefined = leave as is, null anim = clear). */
export function fromHook(i, state, now = Date.now()) {
  // CLAUDEFRIEND_DATE lets e2e fake the calendar for the Friday-the-13th deploy rule.
  const tool = () =>
    fromTool(i.tool_name, i.tool_input, new Date(process.env.CLAUDEFRIEND_DATE ?? now));
  switch (i.hook_event_name) {
    case "SessionStart": {
      const a = {
        startup: "session/session_start.gif",
        resume: "session/resume.gif",
        clear: "session/clear.gif",
      }[i.source];
      return a && act(a, "session-start", i.source, 4000, now);
    }
    case "SessionEnd":
      return i.reason === "clear"
        ? undefined
        : act("session/session_end.gif", "session-end", i.reason, 10_000, now);
    case "UserPromptSubmit":
      // Image placeholders show in the prompt text; voice only if the payload says so (field unverified).
      if (i.input_method === "voice" || i.voice)
        return act("multimodal/voice_input.gif", "voice", "", SHORT, now);
      if (/\[Image #\d+\]/.test(i.prompt ?? ""))
        return act("multimodal/paste_image.gif", "image", "", SHORT, now);
      return act("session/prompt.gif", "prompt", "", SHORT, now);
    case "PermissionRequest":
      return i.tool_name === "AskUserQuestion"
        ? act("working/ask.gif", "ask", "waiting for answer", WAIT, now)
        : act("working/permission.gif", "permission", i.tool_name, WAIT, now);
    case "PreToolUse": {
      const t = tool();
      return t ? act(t.anim, "tool", t.detail, TOOL_MAX, now) : undefined;
    }
    case "PostToolUse": {
      const t = tool();
      const out = JSON.stringify(i.tool_response ?? "");
      if (/CONFLICT \(|Automatic merge failed/.test(out))
        return act("dev_work/merge_conflict.gif", "merge-conflict", t?.detail, 6000, now);
      // Success is confirmed here, so milestones celebrate only now.
      if (t && /^(working\/testing|build\/(build|deploy))\.gif$/.test(t.anim))
        return act("special/celebrate.gif", "milestone", t.detail, SHORT, now);
      return t && act(t.anim, "tool-done", t.detail, 2500, now);
    }
    case "PostToolUseFailure": {
      // A conflicting merge exits non-zero, so it arrives here rather than in PostToolUse.
      // The payload carries only "Exit code N"; git exits 1 on a conflict (128 is a plain failure).
      const conflictCmd =
        /\bgit\s+(merge|rebase|cherry-pick|pull|revert)\b/.test(
          String(i.tool_input?.command),
        ) && /Exit code 1\b/.test(String(i.error));
      if (conflictCmd || /CONFLICT \(|Automatic merge failed/.test(JSON.stringify(i)))
        return act(
          "dev_work/merge_conflict.gif",
          "merge-conflict",
          tool()?.detail,
          6000,
          now,
        );
      return i.is_interrupt
        ? act("session/interrupt.gif", "interrupt", i.tool_name, 4000, now)
        : act(
            "problems/tool_failure.gif",
            "tool-failure",
            tool()?.detail ?? i.tool_name,
            4000,
            now,
          );
    }
    case "Stop":
      return act("session/done.gif", "done", "", 4000, now);
    case "StopFailure": {
      const lim = state.status?.limits ?? {};
      if (
        /ENOTFOUND|ECONNREFUSED|ECONNRESET|ENETUNREACH|ETIMEDOUT|Unable to connect|offline/i.test(
          JSON.stringify(i),
        )
      )
        return act("problems/offline.gif", "offline", i.error, 15_000, now);
      const a =
        {
          authentication_failed: "session/login.gif",
          rate_limit:
            (lim.sevenDay ?? 0) >= (lim.fiveHour ?? 0) && lim.sevenDay >= 100
              ? "limits/limit_7d.gif"
              : "limits/limit_5h.gif",
          billing_error: "limits/limit_api_cost.gif",
        }[i.error] ?? "problems/stop_failure.gif";
      return act(a, "stop-failure", i.error, 15_000, now);
    }
    case "SubagentStart":
      return act(
        (state.agents ?? 0) >= 1 ? "agents/agents_running.gif" : "agents/agent_spawn.gif",
        "agent-start",
        i.agent_type,
        SHORT,
        now,
      );
    case "SubagentStop":
      return act("agents/agent_report.gif", "agent-report", i.agent_type, SHORT, now);
    case "TeammateIdle":
      return act("agents/agent_teammateidle.gif", "teammate-idle", "", 4000, now);
    case "PreCompact":
      return act(
        i.trigger === "auto"
          ? "context/context_autocompact.gif"
          : "context/compacting.gif",
        "compact",
        i.trigger,
        TOOL_MAX,
        now,
      );
    case "PostCompact":
      return act(null, "compact-done", "", 0, now);
    case "CwdChanged":
      return act("session/cwd.gif", "cwd", path.basename(i.cwd ?? ""), SHORT, now);
  }
}

/** Persistent gap filler when no event animation is live; null means "let the app idle". */
function ambient(agents, busy) {
  if (agents > 1) return "agents/agents_running.gif";
  if (agents === 1) return "agents/agent_run.gif";
  return busy ? "idle/idle_look.gif" : null; // no local "thinking" GIF yet
}

function readState(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

function save(file, state) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file + ".tmp", JSON.stringify(state, null, 1));
  fs.renameSync(file + ".tmp", file);
}

function handleHook(i, file, now) {
  const state = readState(file);
  let activity = fromHook(i, state, now);
  // A confirmed permission-mode change is shown unless a prompt/question is on screen.
  const mode = i.permission_mode;
  if (
    mode &&
    state.mode &&
    mode !== state.mode &&
    MODE_ANIM[mode] &&
    !/^(SessionStart|PermissionRequest|PostToolUseFailure|StopFailure)$/.test(
      i.hook_event_name,
    )
  ) {
    activity = act(MODE_ANIM[mode], "mode", mode, 3500, now);
  }
  const ev = i.hook_event_name;
  const agents = Math.max(
    0,
    (state.agents ?? 0) + (ev === "SubagentStart") - (ev === "SubagentStop"),
  );
  const busy =
    ev === "Stop" || ev === "StopFailure" || ev === "SessionEnd"
      ? false
      : ev === "UserPromptSubmit"
        ? true
        : state.busy;
  trace({
    hook: ev,
    tool: i.tool_name,
    anim: activity?.anim,
    event: activity?.event,
    error: typeof i.error === "string" ? i.error.slice(0, 300) : undefined,
    ambient: ambient(agents, busy),
  });
  save(file, {
    ...state,
    v: 1,
    session: i.session_id,
    cwd: i.cwd ?? state.cwd,
    updatedAt: now,
    mode: ev === "SessionStart" && state.mode ? state.mode : (mode ?? state.mode), // let the next hook announce a change across resume
    busy,
    agents,
    ambient: ambient(agents, busy),
    activity: activity === undefined ? state.activity : activity,
  });
  if (ev === "SessionStart") {
    // Housekeeping: drop state files untouched for a day.
    for (const f of fs.readdirSync(DIR)) {
      const p = path.join(DIR, f);
      if (now - fs.statSync(p).mtimeMs > 864e5) fs.rmSync(p, { force: true });
    }
  }
}

/** Status line payload -> status block (+ a transient activity on effort/model/context changes). */
export function fromStatus(i, state, now = Date.now()) {
  const effort = i.effort?.level ?? (typeof i.effort === "string" ? i.effort : undefined);
  const pct = i.context_window?.used_percentage;
  const rl = i.rate_limits ?? {};
  const status = {
    model: i.model?.display_name ?? i.model?.id,
    effort,
    contextPct: pct,
    limits: {
      fiveHour: rl.five_hour?.used_percentage,
      fiveHourResetsAt: rl.five_hour?.resets_at,
      sevenDay: rl.seven_day?.used_percentage,
      sevenDayResetsAt: rl.seven_day?.resets_at,
    },
    anims: {
      effort: effortAnim(effort),
      context: pct == null ? null : CONTEXT_ANIMS[contextBucket(pct)],
      // Only when the account data confirms the limit is hit.
      limit:
        rl.seven_day?.used_percentage >= 100
          ? "limits/limit_7d.gif"
          : rl.five_hour?.used_percentage >= 100
            ? "limits/limit_5h.gif"
            : null,
    },
  };
  status.fast = i.fast_mode ?? i.fastMode; // shortcut: field name unverified, only trusted if present
  if (status.fast) status.anims.fast = "modes/mode_fast.gif";
  const old = state.status ?? {};
  let activity;
  // Several things can change in one update; the model switch is the bigger news, effort stays visible persistently.
  if (status.fast && !old.fast)
    activity = act("modes/mode_fast.gif", "fast-mode", "", 4000, now);
  else if (status.model && old.model && status.model !== old.model)
    activity = act("modes/mode_switch.gif", "model-switch", status.model, 4000, now);
  else if (effort && old.effort && effort !== old.effort)
    activity = act(effortAnim(effort), "effort", effort, 4000, now);
  else if (
    pct != null &&
    old.contextPct != null &&
    contextBucket(pct) > contextBucket(old.contextPct)
  )
    activity = act(
      CONTEXT_ANIMS[contextBucket(pct)],
      "context",
      `${Math.round(pct)}%`,
      4000,
      now,
    );
  return { status, activity };
}

function handleStatus(i, file, raw, now) {
  if (process.env.CLAUDEFRIEND_DUMP)
    fs.appendFileSync(process.env.CLAUDEFRIEND_DUMP, raw.replace(/\s+/g, " ") + "\n"); // e2e: see the real payload
  const state = readState(file);
  const { status, activity } = fromStatus(i, state, now);
  if (activity) trace({ hook: "statusLine", anim: activity.anim, event: activity.event });
  for (const [k, v] of Object.entries(status.anims))
    if (v && v !== state.status?.anims?.[k])
      trace({ hook: "statusLine", anim: v, event: `persistent-${k}` });
  if (JSON.stringify(status) !== JSON.stringify(state.status) || activity) {
    save(file, {
      ...state,
      v: 1,
      session: i.session_id,
      status,
      ...(activity && { activity, updatedAt: now }),
    });
  }
  const chain = process.env.CLAUDEFRIEND_CHAIN; // run the user's existing status line too
  if (chain)
    return process.stdout.write(
      spawnSync(chain, { shell: true, input: raw, encoding: "utf8" }).stdout ?? "",
    );
  const l = status.limits;
  const bit = (k, v) => (v == null ? "" : ` · ${k} ${Math.round(v)}%`);
  process.stdout.write(
    `${status.model ?? "Claude"}${status.effort ? ` · ${status.effort}` : ""}${bit("ctx", status.contextPct)}${bit("5h", l.fiveHour)}${bit("7d", l.sevenDay)}`,
  );
}

function main() {
  const raw = fs.readFileSync(0, "utf8");
  const i = JSON.parse(raw);
  if (!i.session_id) return;
  const file = path.join(DIR, `${i.session_id.replace(/[^\w-]/g, "_")}.json`);
  if (i.hook_event_name) handleHook(i, file, Date.now());
  else handleStatus(i, file, raw, Date.now());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (e) {
    process.stderr.write(`claudefriend-bridge: ${e.message}\n`);
  }
}
