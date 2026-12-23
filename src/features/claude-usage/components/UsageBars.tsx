import { UsageBar } from "./UsageBar";
import type { UsageErrorKind, UsageState } from "../types";

const MESSAGES: Record<UsageErrorKind, string> = {
  not_signed_in: "Sign in to Claude Code to see usage",
  token_expired: "Session expired – open Claude Code to refresh",
  network: "Can't reach Claude – retrying",
  unexpected: "Usage unavailable right now",
};

export function UsageBars({ snapshot, error }: UsageState) {
  return (
    <div className="flex min-w-0 flex-1 flex-col justify-center gap-4 pr-5 pl-4">
      <UsageBar label="5 hour" window={snapshot?.fiveHour ?? null} />
      <UsageBar label="Week" window={snapshot?.sevenDay ?? null} />
      {error && (
        <p className="text-[10px] leading-none text-white/40">{MESSAGES[error]}</p>
      )}
    </div>
  );
}
