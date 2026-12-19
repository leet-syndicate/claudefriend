import { getVersion } from "@tauri-apps/api/app";
import { useEffect, useState } from "react";
import { checkForUpdate, installUpdate } from "../updates/api";
import { useUpdateAvailable } from "../updates/useUpdateAvailable";

type Phase = "idle" | "checking" | "installing";

const button =
  "rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white outline-none hover:bg-white/10 focus-visible:border-claude disabled:opacity-40";

/** Current version, manual update check, and one-click install of what the background check found. */
export function UpdateSection() {
  const available = useUpdateAvailable();
  const [version, setVersion] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getVersion()
      .then(setVersion)
      .catch((e: unknown) => console.error("version", e));
  }, []);

  const check = () => {
    setPhase("checking");
    setMessage(null);
    checkForUpdate()
      .then((found) => setMessage(found ? null : "You are up to date."))
      .catch(() => setMessage("Couldn't check for updates right now."))
      .finally(() => setPhase("idle"));
  };

  const install = () => {
    setPhase("installing");
    setMessage(null);
    installUpdate().catch((e: unknown) => {
      console.error("install update", e);
      setMessage("The update couldn't be installed. Try again later.");
      setPhase("idle");
    });
  };

  return (
    <div className="mt-8 border-t border-white/5 pt-5">
      <h2 className="text-sm">About</h2>
      <div className="mt-3 flex items-center justify-between gap-4">
        <div className="min-w-0 text-xs text-white/45">
          <div>ClaudeFriend {version && `v${version}`}</div>
          {available && (
            <div className="mt-1 text-claude">Version {available.version} is ready.</div>
          )}
          {message && <div className="mt-1">{message}</div>}
        </div>
        {available ? (
          <button
            type="button"
            className={button}
            disabled={phase !== "idle"}
            onClick={install}
          >
            {phase === "installing" ? "Installing…" : "Update and restart"}
          </button>
        ) : (
          <button
            type="button"
            className={button}
            disabled={phase !== "idle"}
            onClick={check}
          >
            {phase === "checking" ? "Checking…" : "Check for updates"}
          </button>
        )}
      </div>
    </div>
  );
}
