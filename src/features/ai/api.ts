import { invoke } from "@tauri-apps/api/core";
import type { AiModel, Speed, CloudSettings, CloudStatus } from "./types";

export const listAiModels = () => invoke<AiModel[]>("list_ai_models");
export const downloadAiModel = (id: string): Promise<void> =>
  invoke("download_ai_model", { id });
export const cancelAiDownload = (id: string): Promise<void> =>
  invoke("cancel_ai_download", { id });
export const removeAiModel = (id: string): Promise<void> =>
  invoke("remove_ai_model", { id });
export const benchmarkAiModel = (id: string) =>
  invoke<Speed>("benchmark_ai_model", { id });

export const getCloudStatus = (cloud: CloudSettings) =>
  invoke<CloudStatus>("cloud_status", { cloud });
export const setCloudKey = (cloud: CloudSettings, key: string): Promise<void> =>
  invoke("set_cloud_key", { cloud, key });
export const listCloudModels = (cloud: CloudSettings) =>
  invoke<string[]>("list_cloud_models", { cloud });
