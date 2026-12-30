import claudeIcon from "../../../../assets/icons/claude.svg";
import { useBlobTrail } from "../hooks/useBlobTrail";

/** Head first, then the drops that trail behind it. */
const DROPS = [56, 40, 28, 18];

/** What the island turns into while carried; the window is centered on the cursor. */
export function DragBlob() {
  const drops = useBlobTrail();
  return (
    <div className="relative h-full w-full">
      {/* Blur, then harden the alpha again: overlapping circles melt into one liquid shape. */}
      <svg aria-hidden className="absolute size-0">
        <filter id="goo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>
      <div className="absolute inset-0 [filter:url(#goo)]">
        {DROPS.map((size, i) => (
          <div
            key={size}
            ref={(element) => {
              drops.current[i] = element;
            }}
            style={{ width: size, height: size, margin: -size / 2 }}
            className={`absolute top-1/2 left-1/2 rounded-full bg-black ${i === 0 ? "animate-blob" : ""}`}
          />
        ))}
      </div>
      <img
        src={claudeIcon}
        alt=""
        draggable={false}
        className="absolute top-1/2 left-1/2 -mt-3 -ml-3 size-6"
      />
    </div>
  );
}
