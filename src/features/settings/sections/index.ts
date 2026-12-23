import { AboutSection } from "./AboutSection";
import { AiModelsSection } from "./AiModelsSection";
import { CloudSection } from "./CloudSection";
import { CommandsSection } from "./CommandsSection";
import { DeveloperSection } from "./DeveloperSection";
import { DictationSection } from "./DictationSection";
import { IslandSection } from "./IslandSection";
import { ListeningSection } from "./ListeningSection";
import type { Section } from "./types";

export type { Section, SectionProps } from "./types";

export const FIRST_SECTION: Section = {
  id: "dictation",
  label: "Dictation",
  icon: "\uf130",
  intro:
    "Speak anywhere and ClaudeFriend types it for you. Speech is recognized on this computer.",
  Body: DictationSection,
};

export const SECTIONS: readonly Section[] = [
  FIRST_SECTION,
  {
    id: "listening",
    label: "Listening",
    icon: "\uf025",
    intro: "When recording starts and stops by itself.",
    Body: ListeningSection,
  },
  {
    id: "commands",
    label: "Voice commands",
    icon: "\uf120",
    intro: "Control the app and your computer by voice.",
    Body: CommandsSection,
  },
  {
    id: "developer",
    label: "Developer",
    icon: "\uf121",
    intro:
      "Understands developer language: terms, identifiers, paths and commands. It types what you say and never writes code for you.",
    Body: DeveloperSection,
  },
  {
    id: "models",
    label: "AI models",
    icon: "\uf2db",
    intro:
      "Optional AI text editing that runs on this computer. Download, switch or remove models.",
    Body: AiModelsSection,
  },
  {
    id: "cloud",
    label: "Cloud",
    icon: "\uf0c2",
    intro:
      "Optional: have a server edit your text instead of this PC. Off until you agree.",
    Body: CloudSection,
  },
  {
    id: "island",
    label: "Island",
    icon: "\uf108",
    intro: "What the island shows and how it behaves.",
    Body: IslandSection,
  },
  {
    id: "about",
    label: "About",
    icon: "\uf05a",
    intro: "Version and updates.",
    Body: AboutSection,
  },
];
