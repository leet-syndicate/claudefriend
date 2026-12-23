import { listen } from "@tauri-apps/api/event";
import { useCallback, useEffect, useState } from "react";
import type { Download } from "../types";

export const percentOf = (d: Download) => Math.floor((d.done / d.total) * 100);

/** The model downloads in progress by id, also ones started before this window opened. */
export function useAiDownload() {
  const [downloads, setDownloads] = useState<Record<string, Download>>({});

  const set = useCallback((id: string, download: Download | null) => {
    setDownloads((all) => {
      if (download) return { ...all, [id]: download };
      return Object.fromEntries(Object.entries(all).filter(([key]) => key !== id));
    });
  }, []);

  useEffect(() => {
    const offs = [
      listen<Download>("ai-download", (e) => set(e.payload.id, e.payload)),
      listen<string>("ai-download-end", (e) => set(e.payload, null)),
    ];
    return () => offs.forEach((off) => void off.then((unlisten) => unlisten()));
  }, [set]);

  return [downloads, set] as const;
}
