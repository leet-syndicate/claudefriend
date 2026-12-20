// Headless end-to-end check: real `claude -p` sessions with the plugin loaded, no UI, no mouse.
// Usage: node plugin/scripts/e2e.mjs [scenario-name ...]   (spends tokens; exits 1 if a scenario misses its expected GIFs)
// Prints how many of the GIFs in assets/Anims were seen firing in a real session.
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const animsDir = path.join(root, "assets/Anims");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cf-e2e-"));
const work = path.join(tmp, "work"); // scratch cwd so nothing touches the repo
const log = path.join(tmp, "trace.jsonl");
fs.mkdirSync(path.join(work, "memory"), { recursive: true });
for (const f of [
  "a.pdf",
  "b.xlsx",
  "c.pptx",
  "screenshot-1.png",
  "README.md",
  "notes.txt",
])
  fs.writeFileSync(path.join(work, f), "x");
const git = (...a) =>
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: work });
git("init", "-q", "-b", "main");
git("config", "user.name", "t");
git("config", "user.email", "t@t");
fs.writeFileSync(path.join(work, "big.txt"), "lorem ipsum dolor sit amet ".repeat(1600));
fs.writeFileSync(path.join(work, "a.txt"), "1\nbase\n3\n");
git("add", ".");
git("commit", "-qm", "base");
git("checkout", "-qb", "other");
fs.writeFileSync(path.join(work, "a.txt"), "1\nother\n3\n");
git("commit", "-qam", "other");
git("checkout", "-q", "main");
fs.writeFileSync(path.join(work, "a.txt"), "1\nmain\n3\n");
git("commit", "-qam", "main"); // so `git merge other` conflicts

const mcpConfig = path.join(tmp, "mcp.json");
fs.writeFileSync(
  mcpConfig,
  JSON.stringify({
    mcpServers: {
      fake: { command: "node", args: [path.join(root, "plugin/scripts/fake-mcp.mjs")] },
    },
  }),
);
const sid = randomUUID();
const TOOLS =
  "Bash Read Write Edit Glob Grep WebSearch WebFetch TodoWrite TaskCreate Task Agent Skill ToolSearch CronCreate mcp__fake__ping";
const list = (...c) => c.map((x, n) => `${n + 1}) ${x}`).join("  ");
const resume = (mode, prompt = "Reply with the single word ok.") => ({
  prompt,
  args: ["--resume", sid, "--permission-mode", mode],
});

// `want`: GIFs this scenario must produce (filled from observed real runs). `args`/`env`/`tools` tweak the claude run.
const scenarios = [
  {
    name: "shell",
    prompt: `Run each of these as its own Bash call, in order, ignore failures, reply ok at the end: ${list(
      "git status --short",
      "git push --dry-run",
      "git commit --dry-run -m x",
      "gh pr --help",
      "docker --version",
      "echo deploy",
      "pnpm test",
      "pnpm build",
      "eslint --version",
      "echo benchmark",
      "echo trivy",
      "curl --version",
      "gdb --version",
      "echo hello",
      "cd memory",
      "cd ..",
      "exit 1",
      "git merge other",
    )}`,
    want: [
      "git/git_dig.gif",
      "git/git_push.gif",
      "git/git_commit.gif",
      "git/git_pr.gif",
      "build/container.gif",
      "build/deploy.gif",
      "working/testing.gif",
      "build/build.gif",
      "dev_work/lint.gif",
      "dev_work/benchmark.gif",
      "dev_work/security.gif",
      "dev_work/api_request.gif",
      "dev_work/debug.gif",
      "tools/bash.gif",
      "problems/tool_failure.gif",
      "dev_work/merge_conflict.gif",
      "special/celebrate.gif",
      "session/session_start.gif",
      "session/prompt.gif",
      "session/done.gif",
      "session/session_end.gif",
    ],
    args: ["--session-id", sid],
  },
  {
    name: "files",
    prompt: `Use the Read tool on each of these files, one call per file, in this order, even though they are not real documents: README.md, a.pdf, b.xlsx, c.pptx, screenshot-1.png. Then reply ok.`,
    want: ["docs/docs_read.gif", "multimodal/pdf.gif", "multimodal/screenshot.gif"],
  },
  {
    name: "tools",
    prompt: `Do these one by one, ignore errors, reply ok at the end: ${list(
      "Write notes.txt with the text hi",
      "Write memory/MEMORY.md with the text hi",
      "Glob *.md",
      "WebFetch https://example.com",
      "WebSearch 'claude code'",
      "create one todo item using TaskCreate or TodoWrite",
      "in ONE message spawn TWO sub-agents in parallel with the Agent tool, each only replying hi",
      "run `sleep 1` with Bash using run_in_background true",
      "invoke the Skill tool with skill 'ponytail:ponytail-help'",
      "call the MCP tool mcp__fake__ping (load it with ToolSearch first)",
      "call CronCreate to schedule the prompt 'hi' in one hour",
    )}`,
    want: [
      "working/writing.gif",
      "docs/memory_write.gif",
      "working/reading.gif",
      "tools/web_fetch.gif",
      "tools/search.gif",
      "working/todo_list.gif",
      "agents/agent_handoff.gif",
      "agents/agent_spawn.gif",
      "agents/agents_running.gif",
      "agents/agent_report.gif",
      "agents/agent_backgroundtask.gif",
      "tools/skills.gif",
      "tools/scheduled_task.gif",
      "agents/agent_run.gif",
    ],
  },
  {
    name: "office",
    prompt:
      "Use the Write tool to create out.xlsx with the text hi, then out.pptx with the text hi. Then reply ok.",
    want: ["multimodal/excel.gif", "multimodal/powerpoint.gif"],
  },
  {
    name: "mcp",
    prompt: "Load the tool mcp__fake__ping with ToolSearch, call it once, then reply ok.",
    args: ["--mcp-config", mcpConfig],
    want: ["tools/tools.gif"],
  },
  {
    name: "friday-deploy",
    prompt: "Run `echo deploy` with Bash, then reply ok.",
    env: { CLAUDEFRIEND_DATE: "2026-11-13T12:00:00" },
    want: [],
  },
  {
    name: "autocompact",
    prompt: "Read big.txt with the Read tool three times, one call each, then reply ok.",
    env: {
      CLAUDE_CODE_AUTO_COMPACT_WINDOW: "20000",
      CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: "10",
    },
    want: [],
  },
  {
    name: "teammate",
    prompt:
      "Create an agent team with one teammate who only replies hi, wait for them to go idle, then reply ok.",
    env: { CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS: "1" },
    want: [],
  },
  { name: "image", prompt: "Reply ok. [Image #1]", want: ["multimodal/paste_image.gif"] },
  {
    name: "mode-plan",
    ...resume("plan"),
    want: ["session/resume.gif", "modes/mode_plan.gif"],
  },
  { name: "mode-edit", ...resume("acceptEdits"), want: ["modes/mode_edit.gif"] },
  { name: "mode-default", ...resume("default"), want: ["modes/mode_default.gif"] },
  { name: "mode-auto", ...resume("auto"), want: ["modes/mode_auto.gif"] },
  { name: "clear", ...resume("default", "/clear"), want: ["session/clear.gif"] },
  { name: "compact", ...resume("default", "/compact"), want: ["context/compacting.gif"] },
  {
    name: "permission",
    prompt: "Run `touch x.txt` with Bash, then reply ok.",
    tools: "Read",
    want: ["working/permission.gif"],
  },
  {
    name: "login-failure",
    prompt: "hi",
    env: { ANTHROPIC_API_KEY: "sk-ant-api03-invalid" },
    want: ["session/login.gif"],
  },
  {
    name: "request-failure",
    prompt: "hi",
    args: ["--model", "claude-does-not-exist"],
    want: ["problems/stop_failure.gif"],
  },
  {
    name: "offline",
    prompt: "hi",
    env: { HTTPS_PROXY: "http://127.0.0.1:9", HTTP_PROXY: "http://127.0.0.1:9" },
    want: ["problems/offline.gif"],
  },
];

const only = process.argv.slice(2);
const seen = new Map(); // anim -> first scenario that produced it
let failed = false;
for (const s of scenarios.filter((s) => !only.length || only.includes(s.name))) {
  fs.rmSync(log, { force: true });
  const r = spawnSync(
    "claude",
    [
      "-p",
      s.prompt,
      "--plugin-dir",
      path.join(root, "plugin"),
      "--allowedTools",
      ...(s.tools ?? TOOLS).split(" "),
      "--max-turns",
      "40",
      ...(s.args ?? []),
    ],
    {
      cwd: work,
      encoding: "utf8",
      env: {
        ...process.env,
        CLAUDEFRIEND_DIR: path.join(tmp, "sessions"),
        CLAUDEFRIEND_LOG: log,
        ...s.env,
      },
      timeout: 600_000,
    },
  );
  await new Promise((res) => setTimeout(res, 2000)); // async hooks may land after exit
  const events = fs.existsSync(log)
    ? fs
        .readFileSync(log, "utf8")
        .trim()
        .split("\n")
        .map((l) => JSON.parse(l))
    : [];
  console.log(`\n== ${s.name} (claude exit ${r.status}) ==`);
  for (const e of events)
    console.log(
      `${e.hook.padEnd(18)} ${String(e.tool ?? "").padEnd(12)} ${e.anim ?? "-"}${e.error ? "   !! " + e.error.replace(/\\s+/g, " ").slice(0, 160) : ""}`,
    );
  const got = new Set(events.flatMap((e) => [e.anim, e.ambient]).filter(Boolean));
  for (const a of got) if (!seen.has(a)) seen.set(a, s.name);
  const missing = s.want.filter((a) => !got.has(a));
  if (missing.length) {
    failed = true;
    console.log(`FAIL ${s.name}, missing: ${missing.join(", ")}`);
  }
}

const all = fs
  .readdirSync(animsDir, { recursive: true })
  .filter((f) => f.replaceAll("\\", "/").endsWith("/full.gif"))
  .map((f) => f.replaceAll("\\", "/").replace(/\/full\.gif$/, ".gif"));
const verified = all.filter((a) => seen.has(a));
const seenFile = path.join(root, "plugin/scripts/.e2e-seen.json");
const prev = fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, "utf8")) : {};
for (const x of verified) prev[x] ??= "headless";
fs.writeFileSync(seenFile, JSON.stringify(prev, null, 1));
console.log(
  `\n${verified.length} of ${all.length} GIFs seen firing in headless sessions (node plugin/scripts/e2e-report.mjs for the combined total)`,
);
console.log(`not seen: ${all.filter((a) => !seen.has(a)).join(" ")}`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
