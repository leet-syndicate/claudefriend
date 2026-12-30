import { invoke } from "@tauri-apps/api/core";

export interface IslandSize {
  readonly width: number;
  readonly height: number;
}

/** Tells the native side which area of the fixed window is the visible pill (logical px). */
export function setIslandHitArea(size: IslandSize): Promise<void> {
  return invoke("set_island_hit_area", { width: size.width, height: size.height });
}

export type Edge = "top" | "bottom" | "left" | "right";

export function getIslandEdge(): Promise<Edge> {
  return invoke("get_island_edge");
}

/** Moves the island with the cursor until release; resolves to the edge it snapped to. */
export function dragIsland(): Promise<Edge> {
  return invoke("drag_island");
}
