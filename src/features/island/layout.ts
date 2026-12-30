import type { Edge } from "../../lib/island-window";

interface Layout {
  /** Where the island sits in its window. */
  stage: string;
  /** Keeps the fixed-size views on the docked edge while the pill resizes. */
  anchor: string;
  corners: string;
}

export const LAYOUT: Record<Edge, Layout> = {
  top: {
    stage: "items-start justify-center",
    anchor: "top-0 left-1/2 -translate-x-1/2",
    corners: "rounded-b-[22px]",
  },
  bottom: {
    stage: "items-end justify-center",
    anchor: "bottom-0 left-1/2 -translate-x-1/2",
    corners: "rounded-t-[22px]",
  },
  left: {
    stage: "items-center justify-start",
    anchor: "top-1/2 left-0 -translate-y-1/2",
    corners: "rounded-r-[18px]",
  },
  right: {
    stage: "items-center justify-end",
    anchor: "top-1/2 right-0 -translate-y-1/2",
    corners: "rounded-l-[18px]",
  },
};

export const isSide = (edge: Edge) => edge === "left" || edge === "right";
