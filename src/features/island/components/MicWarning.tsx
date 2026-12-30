const MESSAGE = "We didn't detect any mic input. Is your microphone muted?";

interface MicWarningProps {
  expanded: boolean;
  silent: boolean;
  side: boolean;
}

/**
 * On the left, mirroring the settings cog. The open island says what is wrong on hover
 * or focus; the closed one only shows the triangle.
 */
const spot = (expanded: boolean, side: boolean) => {
  if (expanded) return "bottom-2.5 left-3";
  return side ? "top-1 left-1/2 -translate-x-1/2" : "top-1/2 left-3 -translate-y-1/2";
};

export function MicWarning({ expanded, silent, side }: MicWarningProps) {
  return (
    <span
      role="img"
      aria-label={MESSAGE}
      aria-hidden={!silent}
      tabIndex={silent && expanded ? 0 : -1}
      className={`group absolute z-10 flex size-7 items-center justify-center text-red-500 outline-none ${spot(expanded, side)} ${silent ? "" : "hidden"} ${expanded ? "" : "pointer-events-none"}`}
    >
      {/* Drawn here: a font glyph can come out looking like an emoji. */}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={expanded ? "size-6" : "size-4.5"}
      >
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
      {expanded && (
        <span className="pointer-events-none absolute bottom-full left-0 mb-1 w-48 rounded-lg border border-white/10 bg-black px-2 py-1.5 text-[11px] text-white/80 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
          {MESSAGE}
        </span>
      )}
    </span>
  );
}
