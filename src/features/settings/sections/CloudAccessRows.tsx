import { useState } from "react";
import { listCloudModels, setCloudKey } from "../../ai/api";
import type { CloudSettings } from "../../ai/types";
import { Select } from "../components/controls/Select";
import { SettingRow } from "../components/controls/SettingRow";
import { TextField } from "../components/fields/TextField";
import { PROVIDERS } from "../model/providers";
import type { SectionProps } from "./types";

export function CloudAccessRows({ ctx }: SectionProps) {
  const c = ctx.settings?.dictation.ai.cloud;
  const [models, setModels] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  if (!c) return null;
  const set = (patch: Partial<CloudSettings>) =>
    ctx.updateAi({ cloud: { ...c, ...patch } });
  const load = () => {
    setMessage("Connecting…");
    listCloudModels(c)
      .then((found) => {
        setModels(found);
        setMessage(`Connected. ${found.length} models available.`);
      })
      .catch((e: unknown) => setMessage(String(e)));
  };
  const save = (key: string) => {
    setCloudKey(c, key)
      .then(() => {
        ctx.cloud.refresh();
        setMessage(key ? "Key saved in Windows Credential Manager." : "");
      })
      .catch((e: unknown) => setMessage(String(e)));
  };
  const options = models.includes(c.model) ? models : [c.model, ...models];
  return (
    <>
      <SettingRow title="Provider" description="Who processes the text.">
        <Select
          label="Provider"
          value={c.provider}
          options={PROVIDERS}
          onChange={(provider) => {
            setModels([]);
            set({ provider: provider as CloudSettings["provider"], model: "" });
          }}
        />
      </SettingRow>
      {c.provider === "custom" && (
        <SettingRow title="Address" description="https://, or a server on this PC.">
          <TextField
            label="Address"
            value={c.url}
            placeholder="https://host/v1"
            onCommit={(url) => set({ url })}
          />
        </SettingRow>
      )}
      <SettingRow
        title="API key"
        description="Kept by Windows, never in the settings file."
      >
        <TextField
          key={c.provider}
          label="API key"
          value=""
          secret
          placeholder={ctx.cloud.status.hasKey ? "saved (type to replace)" : "paste key"}
          onCommit={(key) => key && save(key)}
        />
      </SettingRow>
      <SettingRow title="Cloud model" description="Load the list, then pick one.">
        <Select
          label="Cloud model"
          value={c.model}
          options={options.map((id) => ({ value: id, label: id || "not chosen" }))}
          onChange={(model) => set({ model })}
        />
      </SettingRow>
      <div className="flex items-center gap-3 py-2 text-xs text-white/60">
        <button type="button" onClick={load} className="text-claude underline">
          Load models / test connection
        </button>
        {ctx.cloud.status.hasKey && (
          <button type="button" onClick={() => save("")} className="underline">
            Remove key
          </button>
        )}
        <span className="min-w-0 truncate">{message}</span>
      </div>
    </>
  );
}
