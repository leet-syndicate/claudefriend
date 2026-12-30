import type { KeyboardEvent } from "react";

interface Actions {
  pan: (dx: number, dy: number) => void;
  zoom: (factor: number) => void;
  choose: () => void;
}

/** Arrows move the map, plus and minus zoom, Enter picks the middle. */
export function mapKey(e: KeyboardEvent, step: number, { pan, zoom, choose }: Actions) {
  if (e.key === "ArrowLeft") pan(-step, 0);
  else if (e.key === "ArrowRight") pan(step, 0);
  else if (e.key === "ArrowUp") pan(0, -step);
  else if (e.key === "ArrowDown") pan(0, step);
  else if (e.key === "+" || e.key === "=") zoom(0.7);
  else if (e.key === "-") zoom(1.4);
  else if (e.key === "Enter") choose();
  else return;
  e.preventDefault();
}
