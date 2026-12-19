import { invoke } from "@tauri-apps/api/core";

export interface UpdateInfo {
  readonly version: string;
  readonly notes: string | null;
}

export const getUpdateStatus = (): Promise<UpdateInfo | null> =>
  invoke<UpdateInfo | null>("get_update_status");

export const checkForUpdate = (): Promise<UpdateInfo | null> =>
  invoke<UpdateInfo | null>("check_for_update");

/** Downloads and installs the update, then the app restarts (this call does not return normally). */
export const installUpdate = (): Promise<void> => invoke<undefined>("install_update");
