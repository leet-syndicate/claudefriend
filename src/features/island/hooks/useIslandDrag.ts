import { useEffect, useRef, useState, type PointerEvent } from "react";
import { dragIsland, getIslandEdge, type Edge } from "../../../lib/island-window";

/** Pointer travel (px) that turns a click into a drag. */
const THRESHOLD = 5;

export function useIslandDrag() {
  const [edge, setEdge] = useState<Edge>("top");
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number }>(null);
  const dragged = useRef(false);

  useEffect(() => {
    getIslandEdge()
      .then(setEdge)
      .catch((e: unknown) => console.error("island edge", e));
  }, []);

  const dragHandlers = {
    onPointerDown(event: PointerEvent) {
      dragged.current = false;
      start.current = event.button === 0 ? { x: event.screenX, y: event.screenY } : null;
    },
    onPointerMove(event: PointerEvent) {
      const from = start.current;
      if (!from || !(event.buttons & 1)) return;
      if (Math.hypot(event.screenX - from.x, event.screenY - from.y) < THRESHOLD) return;
      start.current = null;
      dragged.current = true;
      setDragging(true);
      dragIsland()
        .then(setEdge)
        .catch((e: unknown) => console.error("island drag", e))
        .finally(() => setDragging(false));
    },
  };

  /** True if the click being handled is just the end of a drag. */
  const wasDragged = () => dragged.current;

  return { edge, dragging, dragHandlers, wasDragged };
}
