import { percentOf } from "../hooks/useAiDownload";
import type { AiModel, Speed, Download } from "../types";
import { ModelStats } from "./ModelStats";

const button =
  "shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white outline-none hover:bg-white/10 focus-visible:border-claude disabled:opacity-40";

const gigabytes = (bytes: number) => `${(bytes / 1e9).toFixed(1)} GB`;

interface ModelRowProps {
  model: AiModel;
  active: boolean;
  /** This model's download, if one is running. */
  download: Download | null;
  testing: boolean;
  result: Speed | undefined;
  onDownload: () => void;
  onCancel: () => void;
  onUse: () => void;
  onRemove: () => void;
  onTest: () => void;
}

export function ModelRow({ model, active, download, ...on }: ModelRowProps) {
  const percent = download ? percentOf(download) : 0;
  return (
    <div className="border-b border-white/5 py-4 last:border-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm text-white">
            {model.name}
            {active && <span className="ml-2 text-xs text-claude">In use</span>}
          </div>
          <div className="mt-1 text-xs text-white/45">
            {gigabytes(model.size)} · {model.note}
          </div>
          {model.recommended && (
            <div className="mt-1 text-xs text-claude">
              Recommended for this PC: {model.recommended}
            </div>
          )}
          <ModelStats model={model} result={on.result} />
        </div>
        {download ? (
          <div className="flex items-center gap-3">
            <span className="text-xs text-white/70 tabular-nums">{percent}%</span>
            <button type="button" className={button} onClick={on.onCancel}>
              Cancel
            </button>
          </div>
        ) : model.installed ? (
          <div className="flex gap-2">
            {!active && (
              <button type="button" className={button} onClick={on.onUse}>
                Use
              </button>
            )}
            {model.kind === "text" && (
              <button type="button" className={button} onClick={on.onTest}>
                {on.testing ? "Testing…" : "Test speed"}
              </button>
            )}
            <button type="button" className={button} onClick={on.onRemove}>
              Uninstall
            </button>
          </div>
        ) : (
          <button type="button" className={button} onClick={on.onDownload}>
            Download
          </button>
        )}
      </div>
      {download && (
        <div
          role="progressbar"
          aria-label={`Downloading ${model.name}`}
          aria-valuenow={percent}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"
        >
          <div className="h-full bg-claude" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}
