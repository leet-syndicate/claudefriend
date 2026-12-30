import { LAYOUT_WIDTH, visibleCities } from "./labels";
import type { City, View } from "./types";

/** City dots and names; zooming in reveals smaller places. */
export function Cities({ cities, view }: { cities: readonly City[]; view: View }) {
  return (
    <g className="pointer-events-none fill-white/70">
      {visibleCities(cities, view).map(([name, lon, lat]) => (
        // Drawn at a normal font size and scaled: tiny SVG font sizes render badly.
        <g
          key={`${name} ${lon} ${lat}`}
          transform={`translate(${lon + 180} ${90 - lat}) scale(${view.w / LAYOUT_WIDTH})`}
        >
          <circle r={2.5} className="fill-claude" />
          {/* The dark outline keeps names readable across borders. */}
          <text
            x={7}
            y={4}
            fontSize={11}
            className="stroke-black stroke-3 [paint-order:stroke]"
          >
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}
