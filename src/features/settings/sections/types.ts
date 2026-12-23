import type { ComponentType } from "react";
import type { useSettings } from "../hooks/useSettings";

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
