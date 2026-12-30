import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef } from "react";

/** How far behind the head each further drop may fall (px), so the blob never splits. */
const REACH = 22;

/** Makes each drop chase the one ahead of it, in screen space, so the blob swoops. */
export function useBlobTrail() {
  const drops = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    let head: [number, number] | undefined;
    let trail: [number, number][] = [];
    let frame = 0;
    const unlisten = listen<[number, number]>("island-drag", ({ payload }) => {
      head = payload;
    });
    const step = () => {
      if (head) {
        const [x, y] = head;
        if (!trail.length) trail = drops.current.map(() => [x, y]);
        let lead = head;
        trail.forEach((point, i) => {
          point[0] += (lead[0] - point[0]) * (i ? 0.3 : 1);
          point[1] += (lead[1] - point[1]) * (i ? 0.3 : 1);
          lead = point;
          const dx = (point[0] - x) / window.devicePixelRatio;
          const dy = (point[1] - y) / window.devicePixelRatio;
          const fit = Math.min(1, (REACH * i) / (Math.hypot(dx, dy) || 1));
          const element = drops.current[i];
          if (element) element.style.translate = `${dx * fit}px ${dy * fit}px`;
        });
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      unlisten.then((stop) => stop()).catch((e: unknown) => console.error("blob", e));
    };
  }, []);

  return drops;
}
