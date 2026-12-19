import { invoke } from "@tauri-apps/api/core";
import { useEffect, useRef } from "react";

const POLL_MS = 5_000;

/** Ref (not state): read at the moment of use, so polling never re-renders the island. */
export function useMediaPlaying() {
  const playing = useRef(false);

  useEffect(() => {
    const poll = () => {
      invoke<boolean>("is_media_playing")
        .then((value) => {
          playing.current = value;
        })
        .catch(() => {
          playing.current = false;
        });
    };
    poll();
    const id = window.setInterval(poll, POLL_MS);
    return () => window.clearInterval(id);
  }, []);

  return playing;
}
