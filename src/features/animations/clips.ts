import manifestJson from "./manifest.json";

interface Entry {
  readonly enter: number;
  readonly exit: number;
  readonly loops: readonly { file: string; ms: number }[];
}
export const manifest = manifestJson as Record<string, Entry>;

const urls = import.meta.glob<string>(
  ["../../../assets/Anims/**/*.gif", "!../../../assets/Anims/**/full.gif"],
  { eager: true, query: "?url", import: "default" },
);
export const url = (id: string, file: string) =>
  urls[`../../../assets/Anims/${id}/${file}.gif`];

const loaded = new Map<string, HTMLImageElement>(); // held so the decoded GIFs stay in memory

/** Fetches and decodes every piece of an animation ahead of time, so showing it is instant. */
export function preload(id: string) {
  const entry = manifest[id];
  if (!entry) return;
  for (const piece of ["enter", "exit", ...entry.loops.map((l) => l.file)]) {
    const src = url(id, piece);
    if (!src || loaded.has(src)) continue;
    const image = new Image();
    image.src = src;
    image.decode().catch(() => undefined);
    loaded.set(src, image);
  }
}
