import type { ComponentType } from "react";
import { BuzzwordInput } from "./BuzzwordInput";
import { ContributorsSection } from "./ContributorsSection";
import { Dropdown } from "./Dropdown";
import { GpuTip } from "./GpuTip";
import { HotkeyRecorder } from "./HotkeyRecorder";
import { LanguageSelect } from "./LanguageSelect";
import { MicrophoneSelect } from "./MicrophoneSelect";
import { activePreset, PRESETS } from "./presets";
import { SegmentedControl } from "./SegmentedControl";
import { SettingRow } from "./SettingRow";
import { Toggle } from "./Toggle";
import { VocabularyInput } from "./VocabularyInput";
import { UpdateSection } from "./UpdateSection";
import type { useSettings } from "./useSettings";

type Ctx = ReturnType<typeof useSettings>;
export interface SectionProps {
  ctx: Ctx;
}

export interface Section {
  id: string;
  label: string;
  /** Nerd Font glyph. */
  icon: string;
  intro: string;
  Body: ComponentType<SectionProps>;
}

function Dictation({ ctx }: SectionProps) {
  const { settings, microphones, capabilities, updateDictation } = ctx;
  const d = settings?.dictation;
  if (!d) return null;
  const off = !d.enabled;
  const preset = activePreset(d);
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
        title="Preset"
        description={
          preset?.description ?? "Custom: your own mix. Pick one to set it up for you."
        }
      >
        <SegmentedControl
          label="Preset"
          value={preset?.value ?? "custom"}
          disabled={off}
          options={PRESETS}
          onChange={(value) => {
            const chosen = PRESETS.find((p) => p.value === value);
            if (chosen) updateDictation(chosen.patch);
          }}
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
      <SettingRow
        title="Natural speech understanding"
        description="Types what you meant: drops filler words, repetitions and false starts. Sends the transcribed text (not audio) to Anthropic through your Claude Code sign-in, uses your Claude limits and adds a few seconds."
      >
        <Toggle
          label="Natural speech understanding"
          checked={d.naturalSpeech}
          disabled={off}
          onChange={(naturalSpeech) => updateDictation({ naturalSpeech })}
        />
      </SettingRow>
      <SettingRow
        title="AI formatting and rewriting"
        description="Fixes grammar and punctuation, splits paragraphs and can change the writing style. Sends the transcribed text to Anthropic, like natural speech understanding. Terminals get one line."
      >
        <Toggle
          label="AI formatting and rewriting"
          checked={d.aiFormatting}
          disabled={off}
          onChange={(aiFormatting) => updateDictation({ aiFormatting })}
        />
      </SettingRow>
      <Dropdown open={d.aiFormatting}>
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

function Listening({ ctx }: SectionProps) {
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

function Commands({ ctx }: SectionProps) {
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
      </Dropdown>
    </>
  );
}

function Developer({ ctx }: SectionProps) {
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
        <SettingRow
          title="Write spoken code"
          description='"camel case user id" becomes userId, "npm install dash capital D vite" becomes npm install -D vite. Also paths, file names and symbols. Sends text to Anthropic.'
        >
          <Toggle
            label="Write spoken code"
            checked={d.devCode}
            disabled={off}
            onChange={(devCode) => updateDictation({ devCode })}
          />
        </SettingRow>
        <SettingRow
          title="AI prompt optimization"
          description="Removes filler and repetition from prompts while keeping every technical detail and requirement. Sends text to Anthropic."
        >
          <Toggle
            label="AI prompt optimization"
            checked={d.devPrompt}
            disabled={off}
            onChange={(devPrompt) => updateDictation({ devPrompt })}
          />
        </SettingRow>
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

const COLLAPSE_OPTIONS = [
  { value: "0", label: "Never" },
  { value: "10", label: "10 s" },
  { value: "30", label: "30 s" },
  { value: "60", label: "1 min" },
] as const;

function Island({ ctx }: SectionProps) {
  const i = ctx.settings?.island;
  const { updateIsland } = ctx;
  if (!i) return null;
  return (
    <>
      <SettingRow
        title="Animation"
        description="Show Claude's animation when the island is open."
      >
        <Toggle
          label="Animation"
          checked={i.showAnimation}
          onChange={(showAnimation) => updateIsland({ showAnimation })}
        />
      </SettingRow>
      <SettingRow
        title="Usage limits"
        description="Show your Claude usage bars when the island is open."
      >
        <Toggle
          label="Usage limits"
          checked={i.showUsage}
          onChange={(showUsage) => updateIsland({ showUsage })}
        />
      </SettingRow>
      <SettingRow
        title="Collapse automatically"
        description="Close the island by itself some time after you opened it."
      >
        <SegmentedControl
          label="Collapse automatically"
          value={String(i.autoCollapseSeconds)}
          options={COLLAPSE_OPTIONS}
          onChange={(v) => updateIsland({ autoCollapseSeconds: Number(v) })}
        />
      </SettingRow>
      <p className="mt-3 text-xs text-white/35">
        Changes apply the next time the island opens.
      </p>
    </>
  );
}

export const FIRST_SECTION: Section = {
  id: "dictation",
  label: "Dictation",
  icon: "\uf130",
  intro:
    "Speak anywhere and ClaudeFriend types it for you. Speech is recognized on this computer.",
  Body: Dictation,
};

export const SECTIONS: readonly Section[] = [
  FIRST_SECTION,
  {
    id: "listening",
    label: "Listening",
    icon: "\uf025",
    intro: "When recording starts and stops by itself.",
    Body: Listening,
  },
  {
    id: "commands",
    label: "Voice commands",
    icon: "\uf120",
    intro: "Control the app and your computer by voice.",
    Body: Commands,
  },
  {
    id: "developer",
    label: "Developer",
    icon: "\uf121",
    intro:
      "Understands developer language: terms, identifiers, paths and commands. It types what you say and never writes code for you.",
    Body: Developer,
  },
  {
    id: "island",
    label: "Island",
    icon: "\uf108",
    intro: "What the island shows and how it behaves.",
    Body: Island,
  },
  {
    id: "about",
    label: "About",
    icon: "\uf05a",
    intro: "Version and updates.",
    Body: () => (
      <>
        <UpdateSection />
        <ContributorsSection />
      </>
    ),
  },
];
