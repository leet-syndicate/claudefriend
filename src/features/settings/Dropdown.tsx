import type { ReactNode } from "react";

interface DropdownProps {
  open: boolean;
  children: ReactNode;
}

/** Sub-settings that slide open under the row above, as a tinted card. */
export function Dropdown({ open, children }: DropdownProps) {
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="my-3 rounded-xl border border-white/10 bg-white/[0.04] px-4">
          {children}
        </div>
      </div>
    </div>
  );
}
