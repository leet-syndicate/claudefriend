export type DictationMode = "toggle" | "hold";
/** Whisper can only translate into English. */
export type OutputLanguage = "original" | "english";
export type Compute = "auto" | "cpu" | "gpu";

export interface DictationSettings {
  readonly enabled: boolean;
  readonly mode: DictationMode;
  /** "auto" or a Whisper language code such as "de". */
  readonly spokenLanguage: string;
  readonly output: OutputLanguage;
  readonly compute: Compute;
  /** Toggle mode: stop by itself once you stop speaking (waits while you are thinking). */
  readonly autoStop: boolean;
  /** Whole-phrase commands such as "open settings" run instead of being typed. */
  readonly voiceCommands: boolean;
  /** Also "open Discord" / "close VS Code"; needs voiceCommands. */
  readonly appCommands: boolean;
  /** Input device name; null means the system default. */
  readonly microphone: string | null;
  readonly hotkey: string;
  readonly aiCleanup: boolean;
  /** Spoken word that starts listening (stops by itself); empty = off. */
  readonly buzzword: string;
}

export interface Settings {
  readonly dictation: DictationSettings;
}

export interface Microphone {
  readonly name: string;
}

export interface Capabilities {
  /** Name of the GPU the engine can use, or null when this build is CPU-only. */
  readonly gpu: string | null;
}
