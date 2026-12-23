import { useCallback, useEffect, useState } from "react";
import { getCapabilities, getSettings, listMicrophones, saveSettings } from "../api";
import type {
  Capabilities,
  DictationSettings,
  IslandSettings,
  Microphone,
  Settings,
} from "../types";

function message(error: unknown): string {
  return typeof error === "string" ? error : "Something went wrong";
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [microphones, setMicrophones] = useState<Microphone[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities>({ gpu: null });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch((e: unknown) => setError(message(e)));
    getCapabilities()
      .then(setCapabilities)
      .catch((e: unknown) => setError(message(e)));
    listMicrophones()
      .then(setMicrophones)
      .catch((e: unknown) => setError(message(e)));
  }, []);

  /** Applies immediately, saves in the background, rolls back if saving fails. */
  const update = useCallback(
    (change: (current: Settings) => Settings) => {
      if (!settings) return;
      const next = change(settings);
      setSettings(next);
      setError(null);
      saveSettings(next).catch((e: unknown) => {
        setSettings(settings);
        setError(`Could not save: ${message(e)}`);
      });
    },
    [settings],
  );

  const updateDictation = useCallback(
    (patch: Partial<DictationSettings>) =>
      update((s) => ({ ...s, dictation: { ...s.dictation, ...patch } })),
    [update],
  );
  const updateIsland = useCallback(
    (patch: Partial<IslandSettings>) =>
      update((s) => ({ ...s, island: { ...s.island, ...patch } })),
    [update],
  );

  return { settings, microphones, capabilities, error, updateDictation, updateIsland };
}
