import { openSettingsWindow } from "../../settings/api";
import { useUpdateAvailable } from "../../updates/hooks/useUpdateAvailable";

interface SettingsButtonProps {
  visible: boolean;
}

export function SettingsButton({ visible }: SettingsButtonProps) {
  const update = useUpdateAvailable();
  return (
    <button
      type="button"
      aria-label={
        update ? `Open settings (update ${update.version} available)` : "Open settings"
      }
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        openSettingsWindow().catch((e: unknown) =>
          console.error("Failed to open settings", e),
        );
      }}
      className={`absolute right-3 bottom-2.5 z-10 flex size-7 items-center justify-center rounded-full text-base text-white/50 transition-[opacity,color] duration-200 outline-none hover:text-white ${visible ? "opacity-100 delay-150" : "pointer-events-none opacity-0"}`}
    >
      {"\uf013"}
      {update && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 text-[13px] leading-none font-bold text-claude"
        >
          !
        </span>
      )}
    </button>
  );
}
