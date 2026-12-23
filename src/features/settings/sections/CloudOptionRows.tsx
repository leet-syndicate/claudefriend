import type { CloudSettings } from "../../ai/types";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import type { SectionProps } from "./types";

const USE = {
  save: "Short texts stay on your PC when a model is installed; brief cloud effort.",
  balanced: "Everything you enabled goes to the cloud, with modest effort.",
  full: "Longer replies allowed and more thinking, where the model supports it.",
} as const;

export function CloudOptionRows({ ctx }: SectionProps) {
  const c = ctx.settings?.dictation.ai.cloud;
  if (!c) return null;
  const set = (patch: Partial<CloudSettings>) =>
    ctx.updateAi({ cloud: { ...c, ...patch } });
  const used = ctx.cloud.status.usedThisMonth.toLocaleString();
  return (
    <>
      <SettingRow title="Edit text in the cloud" description="Off: editing stays local.">
        <Toggle
          label="Edit text in the cloud"
          checked={c.edit}
          onChange={(edit) => set({ edit })}
        />
      </SettingRow>
      <SettingRow
        title="Compress in the cloud"
        description="Off: compression stays local."
      >
        <Toggle
          label="Compress in the cloud"
          checked={c.compress}
          onChange={(compress) => set({ compress })}
        />
      </SettingRow>
      <SettingRow title="Token use" description={USE[c.tokenUse]}>
        <SegmentedControl
          label="Token use"
          value={c.tokenUse}
          options={[
            { value: "save", label: "Save" },
            { value: "balanced", label: "Balanced" },
            { value: "full", label: "Full" },
          ]}
          onChange={(tokenUse) => set({ tokenUse })}
        />
      </SettingRow>
      <SettingRow
        title="Monthly limit"
        description={`${used} tokens used this month. Over the limit, your PC takes over.`}
      >
        <SegmentedControl
          label="Monthly limit"
          value={String(c.monthlyLimit)}
          options={[
            { value: "0", label: "None" },
            { value: "100000", label: "100k" },
            { value: "1000000", label: "1M" },
            { value: "5000000", label: "5M" },
          ]}
          onChange={(v) => set({ monthlyLimit: Number(v) })}
        />
      </SettingRow>
    </>
  );
}
