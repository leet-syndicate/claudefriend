import { invoke } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { SettingsWindow } from "./SettingsWindow";

/** Tells Rust the page has painted (two frames, so layout is done) so it can show the window. */
function useReadySignal() {
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        invoke("settings_ready").catch((e: unknown) =>
          console.error("settings_ready", e),
        );
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
}

export function SettingsRoot() {
  useReadySignal();
  return (
    <ErrorBoundary>
      <SettingsWindow />
    </ErrorBoundary>
  );
}
