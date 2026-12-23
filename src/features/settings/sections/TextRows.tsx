import { AiNotice } from "../components/controls/AiNotice";
import { Dropdown } from "../components/controls/Dropdown";
import { SegmentedControl } from "../components/controls/SegmentedControl";
import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import type { SectionProps } from "./types";

export function TextRows({ ctx, open }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const ready = ctx.ai.ready;
  const off = !d.enabled || !ready;
  return (
    <>
      {!ready && <AiNotice open={open} />}
      <SettingRow
        title="Natural speech understanding"
        description="Types what you meant: drops filler words, repetitions and false starts. Runs on your PC and adds a moment."
      >
        <Toggle
          label="Natural speech understanding"
          checked={ready && d.naturalSpeech}
          disabled={off}
          onChange={(naturalSpeech) => updateDictation({ naturalSpeech })}
        />
      </SettingRow>
      <SettingRow
        title="AI formatting and rewriting"
        description="Fixes grammar and punctuation, splits paragraphs and can change the writing style. Terminals get one line."
      >
        <Toggle
          label="AI formatting and rewriting"
          checked={ready && d.aiFormatting}
          disabled={off}
          onChange={(aiFormatting) => updateDictation({ aiFormatting })}
        />
      </SettingRow>
      <Dropdown open={ready && d.aiFormatting}>
        <SettingRow title="Writing style" description="How the text should sound.">
          <SegmentedControl
            label="Writing style"
            value={d.writingStyle}
            disabled={off}
            options={[
              { value: "keep", label: "Keep mine" },
              { value: "casual", label: "Casual" },
              { value: "formal", label: "Formal" },
            ]}
            onChange={(writingStyle) => updateDictation({ writingStyle })}
          />
        </SettingRow>
      </Dropdown>
    </>
  );
}
