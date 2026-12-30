import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { Dropdown } from "../components/controls/Dropdown";
import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { TextField } from "../components/fields/TextField";
import type { SectionProps } from "./types";

const GUIDE = "https://github.com/leet-syndicate/claudefriend/blob/main/docs/spotify.md";

export function SpotifyRows({ ctx }: Pick<SectionProps, "ctx">) {
  const d = ctx.settings?.dictation;
  const [status, setStatus] = useState("Not connected");

  useEffect(() => {
    void invoke<boolean>("spotify_connected").then((ok) => ok && setStatus("Connected"));
  }, []);

  if (!d) return null;
  const off = !d.enabled;
  const connect = () => {
    setStatus("Waiting for your browser…");
    invoke("spotify_connect", { clientId: d.spotifyClientId })
      .then(() => setStatus("Connected"))
      .catch((e: unknown) => setStatus(String(e)));
  };
  return (
    <>
      <SettingRow
        title="Spotify commands"
        description='Say "pause Spotify", "unpause Spotify", "next song", "play song …" or "play playlist …".'
      >
        <Toggle
          label="Spotify commands"
          checked={d.spotifyCommands}
          disabled={off}
          onChange={(spotifyCommands) => ctx.updateDictation({ spotifyCommands })}
        />
      </SettingRow>
      <Dropdown open={d.spotifyCommands}>
        <button
          type="button"
          onClick={() => void invoke("open_github_url", { url: GUIDE })}
          className="mt-3 text-xs text-blue-400 underline outline-none hover:text-blue-300 focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Guide: how to connect your Spotify account
        </button>
        <SettingRow
          title="Client ID"
          description="Only for playing by name (needs Premium). Create a free app at developer.spotify.com/dashboard with the redirect URI http://127.0.0.1:8888/callback and paste its Client ID."
        >
          <TextField
            label="Spotify Client ID"
            value={d.spotifyClientId}
            placeholder="Client ID"
            onCommit={(spotifyClientId) => ctx.updateDictation({ spotifyClientId })}
          />
        </SettingRow>
        <SettingRow title="Account" description={status}>
          <button
            type="button"
            disabled={off || !d.spotifyClientId}
            onClick={connect}
            className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-40"
          >
            Connect Spotify
          </button>
        </SettingRow>
      </Dropdown>
    </>
  );
}
