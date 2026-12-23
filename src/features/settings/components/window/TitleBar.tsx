import { getCurrentWindow } from "@tauri-apps/api/window";
import claudeIcon from "../../../../../assets/icons/claude.svg";

interface WindowButtonProps {
  label: string;
  glyph: string;
  onClick: () => void;
  danger?: boolean;
}

function WindowButton({ label, glyph, onClick, danger = false }: WindowButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex size-7 items-center justify-center rounded-full text-sm text-white/50 transition-colors outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 ${danger ? "hover:bg-red-500/80" : "hover:bg-white/10"}`}
    >
      {glyph}
    </button>
  );
}

/** The window's own title bar: drag anywhere on it, minimize and close on the right. */
export function TitleBar() {
  const appWindow = getCurrentWindow();
  const report = (action: string) => (error: unknown) =>
    console.error(`Failed to ${action} settings window`, error);

  return (
    <header
      data-tauri-drag-region
      className="flex h-12 shrink-0 items-center justify-between pr-3 pl-5"
    >
      <div className="pointer-events-none flex items-center gap-2">
        <img src={claudeIcon} alt="" draggable={false} className="size-4" />
        <span className="text-xs tracking-wide text-white/60">Settings</span>
      </div>
      <div className="flex gap-1">
        <WindowButton
          label="Minimize"
          glyph={"\uf068"}
          onClick={() => void appWindow.minimize().catch(report("minimize"))}
        />
        <WindowButton
          label="Close"
          glyph={"\uf00d"}
          danger
          onClick={() => void appWindow.close().catch(report("close"))}
        />
      </div>
    </header>
  );
}
