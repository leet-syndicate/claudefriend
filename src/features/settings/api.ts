import { invoke } from "@tauri-apps/api/core";
import type { Capabilities, Microphone, Settings } from "./types";

export const getSettings = () => invoke<Settings>("get_settings");
export const getCapabilities = () => invoke<Capabilities>("get_dictation_capabilities");
export const listMicrophones = () => invoke<Microphone[]>("list_microphones");

export const saveSettings = (settings: Settings): Promise<void> =>
  invoke("set_settings", { settings });

export const openSettingsWindow = (): Promise<void> => invoke("open_settings_window");
