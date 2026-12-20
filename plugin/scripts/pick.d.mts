export interface SessionState {
  activity?: { anim?: string; until: number; event?: string };
  ambient?: string | null;
  status?: { anims?: Record<string, string | null> };
  updatedAt?: number;
}
export interface PickOptions {
  rng?: () => number;
  previous?: string;
  mediaPlaying?: boolean;
  firstReveal?: boolean;
  updateAvailable?: boolean;
  weather?: string;
  weatherChance?: number;
  persistent?: string | null;
}
export function pickAnim(
  state?: SessionState,
  now?: number,
  options?: PickOptions,
): { anim: string; why: string; holdMs: number };
