import { SegmentedControl } from "../components/controls/SegmentedControl";
import { SettingRow } from "../components/controls/SettingRow";
import type { SectionProps } from "./types";

export function LimitRow({ ctx }: SectionProps) {
  const d = ctx.settings?.dictation;
  if (!d) return null;
  return (
    <SettingRow
      title="Time limit"
      description="Off: talk as long as you like. A limit only guards against a mic left on."
    >
      <SegmentedControl
        label="Time limit"
        value={String(d.ai.limitMinutes)}
        disabled={!d.enabled}
        options={[
          { value: "0", label: "Off" },
          { value: "10", label: "10 min" },
          { value: "30", label: "30 min" },
          { value: "60", label: "1 h" },
        ]}
        onChange={(v) => ctx.updateAi({ limitMinutes: Number(v) })}
      />
    </SettingRow>
  );
}
