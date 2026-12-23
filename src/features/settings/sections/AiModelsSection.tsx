import { Heading } from "../components/controls/Heading";
import { Select } from "../components/controls/Select";
import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { ModelList } from "./ModelList";
import type { SectionProps } from "./types";

export function AiModelsSection({ ctx }: SectionProps) {
  const { ai, settings, updateDictation, updateAi } = ctx;
  const d = settings?.dictation;
  if (!d) return null;
  const installed = ai.models.filter((m) => m.installed && m.kind === "text");
  return (
    <>
      <Heading
        title="Speech recognition"
        hint="Turns your voice into text. Always local."
      />
      <ModelList
        ctx={ctx}
        kind="speech"
        chosen={d.ai.speechModel}
        onUse={(speechModel) => updateAi({ speechModel })}
      />
      <Heading
        title="Text editing"
        hint="Cleans up, formats and writes spoken code. Test speed to compare them."
      />
      <ModelList
        ctx={ctx}
        kind="text"
        chosen={d.aiModel}
        onUse={(aiModel) => updateDictation({ aiModel })}
      />
      <SettingRow
        title="Compress prompts"
        description="Off unless you want it: shortens longer dictations so an AI assistant charges fewer tokens."
      >
        <Toggle
          label="Compress prompts"
          checked={ai.ready && d.ai.compress}
          disabled={!d.enabled || !ai.ready}
          onChange={(compress) => updateAi({ compress })}
        />
      </SettingRow>
      <SettingRow
        title="Compression model"
        description="Which model shortens prompts. A second model needs extra memory."
      >
        <Select
          label="Compression model"
          value={d.ai.compressModel}
          disabled={installed.length === 0 || !d.ai.compress}
          options={[
            { value: "", label: "Same as editing" },
            ...installed.map((m) => ({ value: m.id, label: m.name })),
          ]}
          onChange={(compressModel) => updateAi({ compressModel })}
        />
      </SettingRow>
      {ai.error && <p className="mt-3 text-xs text-red-400">{ai.error}</p>}
      <p className="mt-3 text-xs text-white/35">
        Models run only on this computer. The first text model includes the 31 MB program
        that runs them.
      </p>
    </>
  );
}
