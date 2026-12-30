import { useRef, useState, type PointerEvent } from "react";
import { Cities } from "./Cities";
import { cityNear } from "./hover";
import { mapKey } from "./keys";
import { Marker } from "./Marker";
import { pickAt, pickCity } from "./pick";
import { useMapView } from "./useMapView";
import { ASPECT, type City, type Picked, type WorldData } from "./types";

interface WorldMapProps {
  data: WorldData;
  onPick: (picked: Picked) => void;
}

export function WorldMap({ data, onPick }: WorldMapProps) {
  const { view, zoom, pan } = useMapView();
  const [hovered, setHovered] = useState<City>();
  const drag = useRef<{ x: number; y: number; moved: boolean }>(null);

  /** Screen position -> SVG units. */
  const at = (svg: SVGSVGElement, x: number, y: number) =>
    new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()?.inverse());

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const from = drag.current;
    if (!from) {
      const point = at(e.currentTarget, e.clientX, e.clientY);
      return setHovered(cityNear(data.cities, view, point.x, point.y));
    }
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (!from.moved && Math.hypot(dx, dy) < 5) return;
    const perPixel = view.w / e.currentTarget.clientWidth;
    setHovered(undefined);
    pan(-dx * perPixel, -dy * perPixel);
    drag.current = { x: e.clientX, y: e.clientY, moved: true };
  };

  const release = (e: PointerEvent<SVGSVGElement>) => {
    const clicked = drag.current && !drag.current.moved;
    drag.current = null;
    if (!clicked) return;
    const point = at(e.currentTarget, e.clientX, e.clientY);
    const city = cityNear(data.cities, view, point.x, point.y);
    onPick(city ? pickCity(city) : pickAt(90 - point.y, point.x - 180, data.cities));
  };

  const chooseMiddle = () => {
    const lat = 90 - view.y - view.w / ASPECT / 2;
    onPick(pickAt(lat, view.x + view.w / 2 - 180, data.cities));
  };

  return (
    <svg
      viewBox={`${view.x} ${view.y} ${view.w} ${view.w / ASPECT}`}
      className="aspect-[12/5] w-full cursor-crosshair touch-none rounded-xl border border-white/10 bg-black outline-none select-none focus-visible:border-claude"
      tabIndex={0}
      role="application"
      aria-label="World map. Click your location, or move with arrows, zoom with plus and minus, and press Enter to pick the middle."
      onPointerDown={(e) => {
        e.preventDefault(); // otherwise dragging selects the city names
        e.currentTarget.focus();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={move}
      onPointerUp={release}
      onKeyDown={(e) => mapKey(e, view.w / 10, { pan, zoom, choose: chooseMiddle })}
      onPointerLeave={() => setHovered(undefined)}
      onWheel={(e) => {
        setHovered(undefined);
        const point = at(e.currentTarget, e.clientX, e.clientY);
        zoom(e.deltaY > 0 ? 1.25 : 0.8, point.x, point.y);
      }}
    >
      <g className="fill-neutral-900 stroke-white/20">
        {data.paths.map((d, i) => (
          <path
            key={i}
            d={d}
            vectorEffect="non-scaling-stroke"
            className="transition-colors hover:fill-neutral-800 hover:stroke-claude"
          />
        ))}
      </g>
      <Cities cities={data.cities} view={view} />
      {hovered && <Marker city={hovered} view={view} />}
    </svg>
  );
}
