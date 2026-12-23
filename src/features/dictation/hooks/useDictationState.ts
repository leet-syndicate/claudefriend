import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { IDLE } from "../types";
import type { DictationState } from "../types";

const ERROR_VISIBLE_MS = 4_000;

/** Live dictation state from the native engine; errors clear themselves. */
export function useDictationState(): DictationState {
  const [state, setState] = useState<DictationState>(IDLE);

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    let timer: number | undefined;

    void listen<DictationState>("dictation-state", (event) => {
      window.clearTimeout(timer);
      setState(event.payload);
      if (event.payload.state === "error") {
        timer = window.setTimeout(() => setState(IDLE), ERROR_VISIBLE_MS);
      }
    }).then((off) => {
      if (cancelled) off();
      else unlisten = off;
    });

    return () => {
      cancelled = true;
      unlisten?.();
      window.clearTimeout(timer);
    };
  }, []);

  return state;
}
