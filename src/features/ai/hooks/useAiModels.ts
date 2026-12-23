import { useCallback, useEffect, useState } from "react";
import {
  benchmarkAiModel,
  cancelAiDownload,
  downloadAiModel,
  listAiModels,
  removeAiModel,
} from "../api";
import type { AiModel, Speed } from "../types";
import { useAiDownload } from "./useAiDownload";

export function useAiModels() {
  const [models, setModels] = useState<AiModel[]>([]);
  const [downloads, setDownload] = useAiDownload();
  const active = Object.keys(downloads).length;
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, Speed>>({});

  const refresh = useCallback(() => {
    listAiModels()
      .then(setModels)
      .catch((e: unknown) => setError(String(e)));
  }, []);

  // A download that ended elsewhere (window reopened) changes what is installed.
  useEffect(() => {
    refresh();
  }, [active, refresh]);

  const start = (id: string) => {
    setError(null);
    setDownload(id, { id, done: 0, total: 1 });
    downloadAiModel(id)
      .catch((e: unknown) => setError(String(e)))
      .finally(() => setDownload(id, null));
  };

  const remove = (id: string) => {
    setError(null);
    removeAiModel(id)
      .catch((e: unknown) => setError(String(e)))
      .finally(refresh);
  };

  const test = (id: string) => {
    setError(null);
    setTesting(id);
    benchmarkAiModel(id)
      .then((result) => setResults((all) => ({ ...all, [id]: result })))
      .catch((e: unknown) => setError(String(e)))
      .finally(() => setTesting(null));
  };

  const ready = models.some((m) => m.installed && m.kind === "text");
  const actions = { start, remove, test, cancel: cancelAiDownload };
  return { models, ready, downloads, error, testing, results, ...actions };
}
