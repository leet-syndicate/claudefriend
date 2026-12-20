import { useEffect, useRef, useState } from "react";
import manifestJson from "./manifest.json";

interface Entry {
  readonly enter: number;
  readonly exit: number;
  readonly loops: readonly { file: string; ms: number }[];
}
const manifest = manifestJson as Record<string, Entry>;

const urls = import.meta.glob<string>(
  ["../../../assets/Anims/**/*.gif", "!../../../assets/Anims/**/full.gif"],
  { eager: true, query: "?url", import: "default" },
);
const url = (id: string, file: string) => urls[`../../../assets/Anims/${id}/${file}.gif`];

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

export interface Frame {
  readonly src: string;
  readonly key: number; // changes on every piece, so even the same file restarts
}

/**
 * Plays one animation id (e.g. "git/git_push") as enter -> loop, loop, ... and, when a
 * different id is wanted, as exit -> (the new one's) enter -> loop. The loops are cut short
 * the moment something else is wanted; enter/exit always play out so the seams stay clean.
 */
export function useAnimator(
  wanted: string | undefined,
  enabled: boolean,
): Frame | undefined {
  const [frame, setFrame] = useState<Frame>();
  const wantedRef = useRef(wanted);
  const kick = useRef<() => void>(undefined);

  useEffect(() => {
    wantedRef.current = wanted;
    kick.current?.();
  }, [wanted]);

  useEffect(() => {
    if (!enabled) return;
    let timer = 0;
    let phase: "none" | "enter" | "loop" | "exit" = "none";
    let current = "";
    let lastLoop = "";
    let count = 0;

    const play = (file: string, ms: number) => {
      const src = url(current, file);
      console.debug("[anim] play", current, file, src ? `${ms} ms` : "MISSING FILE");
      if (src) setFrame({ src, key: count++ });
      timer = window.setTimeout(tick, src ? ms : 0);
    };
    function tick() {
      const want = wantedRef.current;
      const next = want ? manifest[want] : undefined;
      if (phase === "exit") phase = "none";
      if (phase === "none") {
        if (!want || !next) {
          setFrame(undefined);
          timer = window.setTimeout(tick, 500);
          return;
        }
        current = want;
        preload(current); // no flicker when a piece swaps in
        phase = "enter";
        return play("enter", next.enter);
      }
      const entry = manifest[current];
      if (!entry) return;
      if (want !== current) {
        phase = "exit";
        return play("exit", entry.exit);
      }
      phase = "loop";
      const options = entry.loops.filter((l) => l.file !== lastLoop);
      const loop = (options.length ? options : entry.loops)[
        Math.floor(Math.random() * (options.length || entry.loops.length))
      ];
      if (!loop) return;
      lastLoop = loop.file;
      play(loop.file, loop.ms);
    }

    kick.current = () => {
      if (phase === "loop" && wantedRef.current !== current) {
        window.clearTimeout(timer);
        tick();
      }
    };
    tick();
    return () => {
      window.clearTimeout(timer);
      kick.current = undefined;
      setFrame(undefined);
    };
  }, [enabled]);

  return frame;
}
