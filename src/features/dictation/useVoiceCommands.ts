import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";

/** Island commands recognized by the dictation engine; settings ones are handled natively. */
export function useVoiceCommands(handlers: { expand: () => void; collapse: () => void }) {
  const { expand, collapse } = handlers;

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    void listen<string>("voice-command", (event) => {
      if (event.payload === "expand") expand();
      else if (event.payload === "collapse") collapse();
    }).then((off) => {
      if (cancelled) off();
      else unlisten = off;
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [expand, collapse]);
}
