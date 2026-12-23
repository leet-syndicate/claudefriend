import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { Dropdown } from "../components/controls/Dropdown";
import { VocabularyInput } from "../components/fields/VocabularyInput";
import { DeveloperAiRows } from "./DeveloperAiRows";
import type { SectionProps } from "./types";

export function DeveloperSection({ ctx, open }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const off = !d.enabled;
  return (
    <>
      <SettingRow
        title="Developer mode"
        description="Listens for programming languages, libraries, tools and your own terms. Runs on this computer."
      >
        <Toggle
          label="Developer mode"
          checked={d.developerMode}
          disabled={off}
          onChange={(developerMode) => updateDictation({ developerMode })}
        />
      </SettingRow>
      <Dropdown open={d.developerMode}>
        <DeveloperAiRows ctx={ctx} open={open} />
        <VocabularyInput
          key={d.devVocabulary}
          value={d.devVocabulary}
          disabled={off}
          onChange={(devVocabulary) => updateDictation({ devVocabulary })}
        />
      </Dropdown>
    </>
  );
}
