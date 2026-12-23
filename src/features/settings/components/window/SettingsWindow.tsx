import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { FIRST_SECTION, SECTIONS } from "../../sections";
import { TitleBar } from "./TitleBar";
import { useSettings } from "../../hooks/useSettings";

export function SettingsWindow() {
  const ctx = useSettings();
  const [section, setSection] = useState(FIRST_SECTION);
  const Body = section.Body;
  const open = (id: string) => setSection(SECTIONS.find((s) => s.id === id) ?? section);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") void getCurrentWindow().close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[22px] border border-white/10 bg-black text-white select-none">
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Settings sections"
          className="flex w-48 shrink-0 flex-col gap-1 px-3 pb-5"
        >
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={s.id === section.id ? "page" : undefined}
              onClick={() => setSection(s)}
              className={`flex items-center gap-4 rounded-lg px-3 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${s.id === section.id ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5 hover:text-white"}`}
            >
              <span
                aria-hidden
                className="flex size-5 shrink-0 items-center justify-center text-base leading-none"
              >
                {s.icon}
              </span>
              {s.label}
            </button>
          ))}
        </nav>
        <main className="flex-1 overflow-y-auto pr-8 pb-7 pl-2 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin]">
          <h1 className="flex items-center gap-4 text-lg">
            <span
              aria-hidden
              className="flex size-7 items-center justify-center text-[1.65rem] leading-none text-claude"
            >
              {section.icon}
            </span>
            {section.label}
          </h1>
          <p className="mt-1 text-xs text-white/45">{section.intro}</p>
          <div className="mt-5">
            <Body ctx={ctx} open={open} />
          </div>
          {ctx.error && <p className="mt-4 text-xs text-red-400">{ctx.error}</p>}
        </main>
      </div>
    </div>
  );
}
