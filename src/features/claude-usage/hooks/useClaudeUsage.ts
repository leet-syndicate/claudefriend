import { useEffect, useState } from "react";
import { fetchClaudeUsage } from "../api";
import type { UsageState } from "../types";

const REFRESH_MS = 60_000;

/** Fetches usage while `active` (the pill is open); Rust caches, so this is cheap. */
export function useClaudeUsage(active: boolean): UsageState {
  const [state, setState] = useState<UsageState>({ snapshot: null, error: null });

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const load = async () => {
      const result = await fetchClaudeUsage();
      if (cancelled) return;
      setState((prev) =>
        result.ok
          ? { snapshot: result.snapshot, error: null }
          : { snapshot: prev.snapshot, error: result.error },
      );
    };

    void load();
    const id = window.setInterval(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [active]);

  return state;
}
