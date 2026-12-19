import { invoke } from "@tauri-apps/api/core";
import type { UsageErrorKind, UsageSnapshot } from "./types";

const KINDS: readonly UsageErrorKind[] = [
  "not_signed_in",
  "token_expired",
  "network",
  "unexpected",
];

function toErrorKind(error: unknown): UsageErrorKind {
  const kind = (error as { kind?: unknown } | null)?.kind;
  return KINDS.find((k) => k === kind) ?? "unexpected";
}

export type UsageResult =
  | { readonly ok: true; readonly snapshot: UsageSnapshot }
  | { readonly ok: false; readonly error: UsageErrorKind };

/** The only place the frontend talks to the (replaceable) Rust usage service. */
export async function fetchClaudeUsage(): Promise<UsageResult> {
  try {
    return { ok: true, snapshot: await invoke<UsageSnapshot>("get_claude_usage") };
  } catch (error) {
    return { ok: false, error: toErrorKind(error) };
  }
}
