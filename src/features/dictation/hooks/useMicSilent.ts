import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";

/** True while the microphone delivers nothing at all, usually because it is muted. */
export function useMicSilent(): boolean {
  const [silent, setSilent] = useState(false);

  useEffect(() => {
    const off = listen<boolean>("mic-silent", (event) => setSilent(event.payload));
    return () => void off.then((unlisten) => unlisten());
  }, []);

  return silent;
}
