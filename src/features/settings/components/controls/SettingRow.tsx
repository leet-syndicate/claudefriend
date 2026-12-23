import type { ReactNode } from "react";

interface SettingRowProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/** Nerd Font glyph per setting, looked up by title so rows stay one-liners. */
const ICONS: Record<string, string> = {
  "Enable dictation": "\uf011",
  Hotkey: "\uf11c",
  Mode: "\uf0ec",
  Microphone: "\uf130",
  "Spoken language": "\uf0ac",
  Output: "\uf1ab",
  "Developer mode": "\uf121",
  "Compress prompts": "\uf066",
  "Compression model": "\uf1c6",
  "Time limit": "\uf254",
  Provider: "\uf0c2",
  Address: "\uf0ac",
  "API key": "\uf084",
  "Cloud model": "\uf2db",
  "Edit text in the cloud": "\uf040",
  "Compress in the cloud": "\uf066",
  "Token use": "\uf080",
  "Monthly limit": "\uf254",
  Preset: "\uf1de",
  "Write spoken code": "\uf120",
  "AI prompt optimization": "\uf0d0",
  "Natural speech understanding": "\uf075",
  "AI formatting and rewriting": "\uf0d0",
  "Writing style": "\uf040",
  Processing: "\uf2db",
  "Stop automatically": "\uf28d",
  "Stop speed": "\uf017",
  Buzzword: "\uf0a1",
  "Buzzword matching": "\uf002",
  "Voice commands": "\uf120",
  "App commands": "\uf2d0",
  Animation: "\uf008",
  "Usage limits": "\uf080",
  "Collapse automatically": "\uf066",
};

export function SettingRow({ title, description, children }: SettingRowProps) {
  const icon = ICONS[title];
  return (
    <div className="flex items-center justify-between gap-6 border-b border-white/5 py-4 last:border-0">
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden
          className="flex size-5 shrink-0 items-center justify-center text-base leading-none text-claude"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-sm text-white">{title}</div>
          {description && <div className="mt-1 text-xs text-white/45">{description}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}
