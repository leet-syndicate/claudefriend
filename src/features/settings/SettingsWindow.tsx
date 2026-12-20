import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect } from "react";
import { BuzzwordInput } from "./BuzzwordInput";
import { Dropdown } from "./Dropdown";
import { GpuTip } from "./GpuTip";
import { HotkeyRecorder } from "./HotkeyRecorder";
import { LanguageSelect } from "./LanguageSelect";
import { MicrophoneSelect } from "./MicrophoneSelect";
import { SegmentedControl } from "./SegmentedControl";
import { SettingRow } from "./SettingRow";
import { TitleBar } from "./TitleBar";
import { Toggle } from "./Toggle";
import { UpdateSection } from "./UpdateSection";
import { useSettings } from "./useSettings";

export function SettingsWindow() {
  const { settings, microphones, capabilities, error, updateDictation } = useSettings();
  const d = settings?.dictation;
  const off = !d?.enabled;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") void getCurrentWindow().close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[22px] border border-white/10 bg-black text-white select-none">
      <TitleBar />
      <main className="flex-1 overflow-y-auto px-8 pb-7 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin]">
        <h1 className="text-lg">Dictation</h1>
        <p className="mt-1 text-xs text-white/45">
          Speak anywhere and ClaudeFriend types it for you. Everything runs on this
          computer.
        </p>

        {d && (
          <div className="mt-5">
            <SettingRow
              title="Enable dictation"
              description="Turns the global hotkey on."
            >
              <Toggle
                label="Enable dictation"
                checked={d.enabled}
                onChange={(v) => updateDictation({ enabled: v })}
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
            <Dropdown open={d.mode === "toggle"}>
              <SettingRow
                title="Stop automatically"
                description="Ends when you stop speaking. If it sounds like you are just thinking, it keeps waiting."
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
              title="Buzzword"
              description="Say it to start listening, in any mode; it stops by itself when you finish. Keeps the microphone and speech model busy. Whisper may spell some names oddly."
            >
              <BuzzwordInput
                key={d.buzzword}
                value={d.buzzword}
                disabled={off}
                onChange={(buzzword) => updateDictation({ buzzword })}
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
              title="AI text cleanup"
              description="Tidy punctuation and filler words."
            >
              <Toggle
                label="AI text cleanup"
                checked={d.aiCleanup}
                disabled={off}
                onChange={(v) => updateDictation({ aiCleanup: v })}
              />
            </SettingRow>
          </div>
        )}

        {error && <p className="mt-4 text-xs text-red-400">{error}</p>}

        <UpdateSection />
      </main>
    </div>
  );
}
