import { LAYOUT_WIDTH } from "./labels";
import type { City, View } from "./types";

/** A thin ring and name tag on the city a click would choose. */
export function Marker({ city, view }: { city: City; view: View }) {
  const [name, lon, lat, country] = city;
  const text = `${name}, ${country}`;
  const width = text.length * 7.2 + 16; // the font is monospaced
  // Near the right edge the tag opens to the left.
  const flip = lon + 180 + ((width + 14) * view.w) / LAYOUT_WIDTH > view.x + view.w;
  const left = flip ? -width - 12 : 12;
  return (
    <g
      className="pointer-events-none"
      transform={`translate(${lon + 180} ${90 - lat}) scale(${view.w / LAYOUT_WIDTH})`}
    >
      <circle r={8} className="fill-claude/20 stroke-claude" />
      <circle r={3} className="fill-claude" />
      <rect
        x={left}
        y={-11}
        width={width}
        height={22}
        rx={6}
        className="fill-black stroke-claude"
      />
      <text x={left + 8} y={4} fontSize={12} className="fill-white">
        {text}
      </text>
    </g>
  );
}
