import { SettingRow } from "../components/controls/SettingRow";
import { Toggle } from "../components/controls/Toggle";
import { Dropdown } from "../components/controls/Dropdown";
import { SpotifyRows } from "./SpotifyRows";
import type { SectionProps } from "./types";

export function CommandsSection({ ctx }: SectionProps) {
  const d = ctx.settings?.dictation;
  const { updateDictation } = ctx;
  if (!d) return null;
  const off = !d.enabled;
  return (
    <>
      <SettingRow
        title="Voice commands"
        description='Say "open settings", "close settings", "expand" or "collapse". Only whole phrases count.'
      >
        <Toggle
          label="Voice commands"
          checked={d.voiceCommands}
          disabled={off}
          onChange={(voiceCommands) => updateDictation({ voiceCommands })}
        />
      </SettingRow>
      <Dropdown open={d.voiceCommands}>
        <SettingRow
          title="App commands"
          description='Say "open Discord" or "close VS Code". Any short phrase starting with open, close, start or quit is run instead of typed. Close ends the app immediately.'
        >
          <Toggle
            label="App commands"
            checked={d.appCommands}
            disabled={off}
            onChange={(appCommands) => updateDictation({ appCommands })}
          />
        </SettingRow>
        <Dropdown open={d.appCommands}>
          <SettingRow
            title="Advanced commands"
            description='The AI on your PC works out whether "open …" means an installed app or a website. Websites need a downloaded AI model.'
          >
            <Toggle
              label="Advanced commands"
              checked={d.advancedCommands}
              disabled={off}
              onChange={(advancedCommands) => updateDictation({ advancedCommands })}
            />
          </SettingRow>
        </Dropdown>
        <SpotifyRows ctx={ctx} />
      </Dropdown>
    </>
  );
}
