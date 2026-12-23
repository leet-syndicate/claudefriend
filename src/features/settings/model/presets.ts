import type { DictationSettings } from "../types";

interface Preset {
  readonly value: "speed" | "balanced" | "quality";
  readonly label: string;
  readonly description: string;
  readonly needsAi: boolean;
  /** Only what changes processing time. Writing style and listening stay the user's. */
  readonly patch: Partial<DictationSettings>;
}

export const PRESETS: readonly Preset[] = [
  {
    value: "speed",
    label: "Speed",
    description: "Fastest: typed as spoken, no AI.",
    needsAi: false,
    patch: {
      naturalSpeech: false,
      aiFormatting: false,
      devCode: false,
      devPrompt: false,
      compute: "auto",
    },
  },
  {
    value: "balanced",
    label: "Balanced",
    description: "Removes fillers and false starts with the AI model on your PC.",
    needsAi: true,
    patch: { naturalSpeech: true, aiFormatting: false, compute: "auto" },
  },
  {
    value: "quality",
    label: "Quality",
    description: "Also fixes grammar and structures paragraphs. Takes the longest.",
    needsAi: true,
    patch: { naturalSpeech: true, aiFormatting: true, compute: "auto" },
  },
];

/** The preset these settings currently match, if any. */
export const activePreset = (d: DictationSettings): Preset | undefined =>
  PRESETS.find((p) =>
    Object.entries(p.patch).every(([k, v]) => d[k as keyof DictationSettings] === v),
  );
