import { AiNotice } from "../components/controls/AiNotice";
import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import type { SectionProps } from "./types";

export function DeveloperAiRows({ ctx, open }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const ready = ctx.ai.ready;
  const off = !d.enabled || !ready;
  return (
    <>
      {!ready && <AiNotice open={open} />}
      <SettingRow
        title="Write spoken code"
        description='"camel case user id" becomes userId, "npm install dash capital D vite" becomes npm install -D vite. Also paths, file names and symbols.'
      >
        <Toggle
          label="Write spoken code"
          checked={ready && d.devCode}
          disabled={off}
          onChange={(devCode) => updateDictation({ devCode })}
        />
      </SettingRow>
      <SettingRow
        title="AI prompt optimization"
        description="Removes filler and repetition from prompts while keeping every technical detail and requirement."
      >
        <Toggle
          label="AI prompt optimization"
          checked={ready && d.devPrompt}
          disabled={off}
          onChange={(devPrompt) => updateDictation({ devPrompt })}
        />
      </SettingRow>
      <SettingRow
        title="Compress prompts"
        description="Shortens longer prompts so an AI assistant charges fewer tokens. Every requirement stays."
      >
        <Toggle
          label="Compress prompts"
          checked={ready && d.ai.compress}
          disabled={off}
          onChange={(compress) => ctx.updateAi({ compress })}
        />
      </SettingRow>
    </>
  );
}
