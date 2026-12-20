# claudefriend-bridge

Claude Code plugin that tells ClaudeFriend what Claude is doing.

Install: `/plugin install claudefriend-bridge --marketplace leet-syndicate/claudefriend` (full guide in the repo README).
Dev: `claude --plugin-dir ./plugin`

Status line (needed for 5h/7d limits, effort, context, model; hooks don't carry these) in `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node C:/path/to/ClaudeFriend/plugin/scripts/bridge.mjs"
  }
}
```

Already have a status line? Keep it: set env `CLAUDEFRIEND_CHAIN` to its command and the bridge runs it and prints its output.

## Output

`<claude config dir>/claudefriend/sessions/<session_id>.json`, newest `updatedAt` = active session.

- `activity`: `{anim, event, detail, at, until}`. `anim` is relative to `assets/Anims`. Show it while `now < until`.
- `busy`: prompt submitted and not yet stopped (use for a "thinking" gap filler).
- `status.anims`: persistent `effort`, `context`, `limit` (limit only when confirmed at 100%).
- `mode`, `agents`, `status.limits`, `status.model`.

Test: `node --test plugin/scripts`

Headless check against a real Claude: `node plugin/scripts/e2e.mjs`. Set `CLAUDEFRIEND_LOG=<file>` to get a JSONL trace of every event, `CLAUDEFRIEND_DIR` to redirect state files.

## Picking what to show

`scripts/pick.mjs` exports `pickAnim(state, now, opts)`: live event > confirmed limit > ambient (sub-agents / thinking) > idle rotation.
Idle covers sleep after 10 min inactive, yawn / night owl late at night, disco/dj/radio boosted while media plays, `hello` on first reveal,
`update_available` if the app says so, and weather with a small chance when `opts.weather` is set (`weatherFromWmo(code)` maps Open-Meteo codes).

Full e2e (`node plugin/scripts/e2e.mjs [scenario...]`, ~10 min, spends tokens) runs real headless sessions and prints how many GIFs fired. Needs `claude` on PATH; uses a throwaway git repo and a fake MCP server (`fake-mcp.mjs`).

## Verification

- `node plugin/scripts/e2e.mjs` real headless sessions (about 10 min, tokens).
- `node plugin/scripts/e2e-tty.mjs` real interactive session through a pseudo-terminal (about 15 min, tokens): status line, effort, model switch, context buckets, AskUserQuestion. Needs `npm i --no-save node-pty`. It restores the effort and model settings it touches; it still accepts the folder-trust dialog for its throwaway temp directory.
- `node plugin/scripts/e2e-report.mjs` merges the results (free): real / replayed on a real payload / app-side / not verified.

Known unreachable: `CwdChanged` never fires, Esc fires no hook, fast mode and API-cost limits need an account that has them, and `voice_input`/`teammate_idle` have no known trigger.
