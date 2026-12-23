import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { getUpdateStatus, type UpdateInfo } from "../api";

const FAKE_UPDATE: UpdateInfo = { version: "9.9.9", notes: null };

/** The update the background check found, if any; updates live when one is found later. */
export function useUpdateAvailable(): UpdateInfo | null {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    getUpdateStatus()
      .then((found) => {
        if (!cancelled) setUpdate(found);
      })
      .catch((e: unknown) => console.error("update status", e));
    void listen<UpdateInfo>("update-available", (event) => setUpdate(event.payload)).then(
      (off) => {
        if (cancelled) off();
        else unlisten = off;
      },
    );

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  // Dev preview only: import.meta.env.DEV is false in release builds, so this is dead code there.
  if (import.meta.env.DEV && import.meta.env.VITE_FAKE_UPDATE === "1") return FAKE_UPDATE;
  return update;
}
