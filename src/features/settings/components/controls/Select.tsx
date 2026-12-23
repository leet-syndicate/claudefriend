import { useEffect, useRef, useState } from "react";

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

interface SelectProps {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

/** Island-styled drop-down (the native one can't be themed). */
export function Select({ label, value, options, onChange, disabled }: SelectProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // don't also close the window
      setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);

  return (
    <div ref={root} className="relative w-56">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-white outline-none hover:bg-white/10 focus-visible:border-claude disabled:opacity-40"
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <span className="text-white/40">{open ? "\uf077" : "\uf078"}</span>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute right-0 left-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-lg border border-white/10 bg-neutral-950 p-1 shadow-xl"
        >
          {options.map((o) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={`cursor-pointer truncate rounded-md px-2 py-1.5 text-xs hover:bg-white/10 ${
                o.value === value ? "text-claude" : "text-white/80"
              }`}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
