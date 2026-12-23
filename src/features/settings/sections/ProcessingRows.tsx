import { SettingRow } from "../components/controls/SettingRow";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { GpuTip } from "../components/fields/GpuTip";
import type { SectionProps } from "./types";

export function ProcessingRows({ ctx }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const off = !d.enabled;
  const { capabilities } = ctx;
  return (
    <>
      <SettingRow
        title="Processing"
        description={
          capabilities.gpu
            ? `GPU: ${capabilities.gpu}. Auto uses it when it helps.`
            : "Running on the CPU. No compatible graphics card was found (see below)."
        }
      >
        <SegmentedControl
          label="Processing"
          value={d.compute}
          disabled={off}
          options={[
            { value: "auto", label: "Auto" },
            { value: "cpu", label: "CPU" },
            { value: "gpu", label: "GPU", disabled: !capabilities.gpu },
          ]}
          onChange={(compute) => updateDictation({ compute })}
        />
      </SettingRow>
      {!capabilities.gpu && <GpuTip />}
    </>
  );
}
