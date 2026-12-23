import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { LanguageSelect } from "../components/fields/LanguageSelect";
import { MicrophoneSelect } from "../components/fields/MicrophoneSelect";
import type { SectionProps } from "./types";

export function SpeechRows({ ctx }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const off = !d.enabled;
  const { microphones } = ctx;
  return (
    <>
      <SettingRow title="Microphone" description="Which input to listen to.">
        <MicrophoneSelect
          value={d.microphone}
          microphones={microphones}
          disabled={off}
          onChange={(microphone) => updateDictation({ microphone })}
        />
      </SettingRow>
      <SettingRow
        title="Private microphone"
        description="While dictating, other apps like Discord get silence instead of your voice. Falls back to normal sharing if Windows won't allow exclusive control of this microphone."
      >
        <Toggle
          label="Private microphone"
          checked={d.exclusiveMic}
          disabled={off}
          onChange={(exclusiveMic) => updateDictation({ exclusiveMic })}
        />
      </SettingRow>
      <SettingRow
        title="Spoken language"
        description="Auto-detect works for any language; pick one to make it a bit faster."
      >
        <LanguageSelect
          value={d.spokenLanguage}
          disabled={off}
          onChange={(spokenLanguage) => updateDictation({ spokenLanguage })}
        />
      </SettingRow>
      <SettingRow
        title="Output"
        description={
          d.output === "english"
            ? "Whatever you say is typed in English. Fewer tokens for Claude."
            : "Typed in the language you spoke. Translation only goes to English."
        }
      >
        <SegmentedControl
          label="Output language"
          value={d.output}
          disabled={off}
          options={[
            { value: "original", label: "As spoken" },
            { value: "english", label: "English" },
          ]}
          onChange={(output) => updateDictation({ output })}
        />
      </SettingRow>
    </>
  );
}
