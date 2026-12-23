import type { ComponentType } from "react";
import type { useSettings } from "../hooks/useSettings";

export type Ctx = ReturnType<typeof useSettings>;
export interface SectionProps {
  ctx: Ctx;
  /** Jumps to another settings page. */
  open: (section: string) => void;
}

export interface Section {
  id: string;
  label: string;
  /** Nerd Font glyph. */
  icon: string;
  intro: string;
  Body: ComponentType<SectionProps>;
}
