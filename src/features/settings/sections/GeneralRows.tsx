import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { HotkeyRecorder } from "../components/fields/HotkeyRecorder";
import type { SectionProps } from "./types";

export function GeneralRows({ ctx }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const off = !d.enabled;
  return (
    <>
      <SettingRow title="Enable dictation" description="Turns the global hotkey on.">
        <Toggle
          label="Enable dictation"
          checked={d.enabled}
          onChange={(v) => updateDictation({ enabled: v })}
        />
      </SettingRow>
      <SettingRow
        title="Hotkey"
        description="Click, then press the new combo (Ctrl, Shift, Alt or Win plus a key)."
      >
        <HotkeyRecorder
          value={d.hotkey}
          disabled={off}
          onChange={(hotkey) => updateDictation({ hotkey })}
        />
      </SettingRow>
      <SettingRow
        title="Mode"
        description={
          d.mode === "hold"
            ? "Listens while you hold the hotkey."
            : "Press once to start, press again to stop."
        }
      >
        <SegmentedControl
          label="Mode"
          value={d.mode}
          disabled={off}
          options={[
            { value: "toggle", label: "Toggle" },
            { value: "hold", label: "Hold" },
          ]}
          onChange={(mode) => updateDictation({ mode })}
        />
      </SettingRow>
    </>
  );
}
