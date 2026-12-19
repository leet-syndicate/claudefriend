export interface UsageWindow {
  /** Percent used, 0-100. */
  readonly utilization: number;
  readonly resetsAt: string | null;
}

export interface UsageSnapshot {
  readonly fiveHour: UsageWindow | null;
  readonly sevenDay: UsageWindow | null;
}

export type UsageErrorKind = "not_signed_in" | "token_expired" | "network" | "unexpected";

export interface UsageState {
  /** Last good data; kept on screen if a later refresh fails. */
  readonly snapshot: UsageSnapshot | null;
  readonly error: UsageErrorKind | null;
}
