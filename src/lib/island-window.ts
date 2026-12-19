import { invoke } from "@tauri-apps/api/core";

export interface IslandSize {
  readonly width: number;
  readonly height: number;
}

/** Tells the native side which area of the fixed window is the visible pill (logical px). */
export function setIslandHitArea(size: IslandSize): Promise<void> {
  return invoke("set_island_hit_area", { width: size.width, height: size.height });
}
