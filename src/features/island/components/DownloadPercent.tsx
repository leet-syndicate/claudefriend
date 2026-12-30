import { percentOf, useAiDownload } from "../../ai/hooks/useAiDownload";

interface DownloadPercentProps {
  expanded: boolean;
  side: boolean;
}

/** On the right of the island while an AI model downloads; next to the cog when open. */
export function DownloadPercent({ expanded, side }: DownloadPercentProps) {
  const [downloads] = useAiDownload();
  const running = Object.values(downloads);
  if (running.length === 0) return null;
  // One figure for all of them: bytes done out of bytes wanted.
  const total = running.reduce((sum, d) => ({
    ...sum,
    done: sum.done + d.done,
    total: sum.total + d.total,
  }));
  const closed = side
    ? "bottom-1 left-1/2 -translate-x-1/2"
    : "top-1/2 right-2 -translate-y-1/2";
  return (
    <span
      aria-label="AI model download"
      className={`pointer-events-none absolute z-10 text-[11px] text-white/60 tabular-nums ${expanded ? "right-11 bottom-4" : closed}`}
    >
      {percentOf(total)}%
    </span>
  );
}
