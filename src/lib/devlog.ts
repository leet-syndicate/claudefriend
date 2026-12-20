import { invoke } from "@tauri-apps/api/core";

const send = (level: string, message: string) => {
  void invoke("dev_log", { level, message }).catch(() => undefined);
};

const text = (value: unknown) => {
  if (typeof value === "string") return value;
  if (value instanceof Error) return value.stack ?? value.message;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

/**
 * Dev only: mirrors the console, uncaught errors and long tasks into the `pnpm tauri dev`
 * terminal, and sends a heartbeat so the native watchdog can tell when this page freezes.
 */
export function installDevLog(view: string) {
  if (!import.meta.env.DEV) return;
  for (const level of ["log", "info", "warn", "error", "debug"] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      send(level, `${view}: ${args.map(text).join(" ")}`);
    };
  }
  window.addEventListener("error", (e) =>
    send("error", `${view}: uncaught ${e.message} (${e.filename}:${e.lineno})`),
  );
  window.addEventListener("unhandledrejection", (e) =>
    send("error", `${view}: unhandled rejection ${text(e.reason)}`),
  );
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries())
      send(
        "warn",
        `${view}: long task, page blocked for ${Math.round(entry.duration)} ms`,
      );
  }).observe({ entryTypes: ["longtask"] });
  if (view === "island") {
    window.setInterval(() => void invoke("ui_heartbeat").catch(() => undefined), 1000);
  }
  send("info", `${view}: dev logging on`);
}
