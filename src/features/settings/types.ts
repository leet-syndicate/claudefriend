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
  /** Local: primes speech recognition with technical terms and devVocabulary. */
  readonly developerMode: boolean;
  /** Developer mode: Claude writes dictated identifiers, paths, commands and symbols as code. */
  readonly devCode: boolean;
  /** Developer mode: Claude tidies a dictated AI prompt, keeping every requirement. */
  readonly devPrompt: boolean;
  /** The user's own terms, one per line or comma separated. */
  readonly devVocabulary: string;
  /** Whole-phrase commands such as "open settings" run instead of being typed. */
  readonly voiceCommands: boolean;
  /** Also "open Discord" / "close VS Code"; needs voiceCommands. */
  readonly appCommands: boolean;
  /** Input device name; null means the system default. */
  readonly microphone: string | null;
  /** Hold the microphone exclusively while listening so other apps hear nothing. */
  readonly exclusiveMic: boolean;
  readonly hotkey: string;
  /** Claude fixes grammar, punctuation and paragraphs; sends the text to Anthropic. */
  readonly aiFormatting: boolean;
  /** Writing style for aiFormatting. */
  readonly writingStyle: "keep" | "casual" | "formal";
  /** Claude rewrites the transcript into what was meant; sends the text to Anthropic. */
  readonly naturalSpeech: boolean;
  /** Spoken word that starts listening (stops by itself); empty = off. */
  readonly buzzword: string;
  /** How long a pause must last before auto-stop ends the recording. */
  readonly autoStopSpeed: "quick" | "balanced" | "patient";
  /** How loosely a heard word may match the buzzword. */
  readonly buzzwordMatch: "strict" | "normal" | "lenient";
}

export interface IslandSettings {
  readonly showAnimation: boolean;
  readonly showUsage: boolean;
  /** Seconds after opening until the island collapses by itself; 0 = never. */
  readonly autoCollapseSeconds: number;
}

export interface Settings {
  readonly dictation: DictationSettings;
  readonly island: IslandSettings;
}

export interface Microphone {
  readonly name: string;
}

export interface Capabilities {
  /** Name of the GPU the engine can use, or null when this build is CPU-only. */
  readonly gpu: string | null;
}
