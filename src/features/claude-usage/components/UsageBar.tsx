import { formatReset } from "../../../lib/format-reset";
import type { UsageWindow } from "../types";

interface UsageBarProps {
  label: string;
  window: UsageWindow | null;
}

export function UsageBar({ label, window }: UsageBarProps) {
  const percent = window?.utilization ?? 0;
  const reset = formatReset(window?.resetsAt ?? null);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-[11px] leading-none text-white/60">
        <span>{label}</span>
        <span>
          {reset && <span className="mr-2 text-white/35">{reset}</span>}
          <span className="text-white">{window ? `${Math.round(percent)}%` : "–"}</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="bg-claude h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
