import type { ReactNode } from "react";

interface SettingRowProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function SettingRow({ title, description, children }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-white/5 py-4 last:border-0">
      <div className="min-w-0">
        <div className="text-sm text-white">{title}</div>
        {description && <div className="mt-1 text-xs text-white/45">{description}</div>}
      </div>
      {children}
    </div>
  );
}
