import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { Dropdown } from "../components/controls/Dropdown";
import { BuzzwordInput } from "../components/fields/BuzzwordInput";
import type { SectionProps } from "./types";

export function ListeningSection({ ctx }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const off = !d.enabled;
  return (
    <>
      <Dropdown open={d.mode === "toggle"}>
        <SettingRow
          title="Stop automatically"
          description="Ends when you stop speaking. If it sounds like you are just thinking, it keeps waiting. Buzzword sessions always stop automatically."
        >
          <Toggle
            label="Stop automatically"
            checked={d.autoStop}
            disabled={off}
            onChange={(autoStop) => updateDictation({ autoStop })}
          />
        </SettingRow>
      </Dropdown>
      <SettingRow
        title="Stop speed"
        description="How long a pause has to last before it ends. Quick suits short commands; Patient suits thinking out loud."
      >
        <SegmentedControl
          label="Stop speed"
          value={d.autoStopSpeed}
          disabled={off}
          options={[
            { value: "quick", label: "Quick" },
            { value: "balanced", label: "Balanced" },
            { value: "patient", label: "Patient" },
          ]}
          onChange={(autoStopSpeed) => updateDictation({ autoStopSpeed })}
        />
      </SettingRow>
      <SettingRow
        title="Buzzword"
        description="Say it to start listening, in any mode; it stops by itself when you finish. Keeps the microphone and speech model busy."
      >
        <BuzzwordInput
          key={d.buzzword}
          value={d.buzzword}
          disabled={off}
          onChange={(buzzword) => updateDictation({ buzzword })}
        />
      </SettingRow>
      <SettingRow
        title="Buzzword matching"
        description="Whisper may spell names oddly. Lenient catches more mishearings but can trigger on similar words; Strict needs it nearly exact."
      >
        <SegmentedControl
          label="Buzzword matching"
          value={d.buzzwordMatch}
          disabled={off || !d.buzzword}
          options={[
            { value: "strict", label: "Strict" },
            { value: "normal", label: "Normal" },
            { value: "lenient", label: "Lenient" },
          ]}
          onChange={(buzzwordMatch) => updateDictation({ buzzwordMatch })}
        />
      </SettingRow>
    </>
  );
}
