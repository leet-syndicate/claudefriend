// Vite resolves every idle GIF (including other_idle/) to a served URL at build time.
const modules = import.meta.glob<string>("../../../assets/Anims/idle/**/*.gif", {
  eager: true,
  query: "?url",
  import: "default",
});

const MUSIC_GIF = /\/(disco|dj|radio)\.gif$/;
/** While media is playing, music-themed GIFs are this many times likelier. */
const MUSIC_BOOST = 2;

const IDLE_GIFS = Object.entries(modules).map(([path, url]) => ({
  url,
  music: MUSIC_GIF.test(path),
}));

/**
 * Random idle GIF, never the same one twice in a row (when there is a choice).
 * With `mediaPlaying`, the disco/dj/radio GIFs get a slight boost.
 */
export function pickIdleGif(previous?: string, mediaPlaying = false): string | undefined {
  const pool =
    IDLE_GIFS.length > 1 ? IDLE_GIFS.filter((g) => g.url !== previous) : IDLE_GIFS;
  const weight = (g: (typeof IDLE_GIFS)[number]) =>
    mediaPlaying && g.music ? MUSIC_BOOST : 1;

  let roll = Math.random() * pool.reduce((sum, g) => sum + weight(g), 0);
  for (const gif of pool) {
    roll -= weight(gif);
    if (roll < 0) return gif.url;
  }
  return pool.at(-1)?.url;
}
