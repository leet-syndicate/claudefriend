// Downloads the Whisper model the dictation engine loads (multilingual, quantized, ~190 MB).
import { createWriteStream, existsSync, mkdirSync, renameSync } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { join } from "node:path";

const FILE = "ggml-small-q5_1.bin";
const URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${FILE}`;
// Must match Tauri's app_local_data_dir for the app identifier in tauri.conf.json.
const dir = join(process.env.LOCALAPPDATA ?? "", "dev.claudefriend.app", "models");
const target = join(dir, FILE);

if (existsSync(target)) {
  console.log(`Already downloaded: ${target}`);
  process.exit(0);
}
mkdirSync(dir, { recursive: true });

const response = await fetch(URL);
if (!response.ok || !response.body)
  throw new Error(`Download failed: HTTP ${response.status}`);

const total = Number(response.headers.get("content-length") ?? 0);
let received = 0;
let lastPercent = -1;
const body = Readable.fromWeb(response.body);
body.on("data", (chunk) => {
  received += chunk.length;
  const percent = total ? Math.floor((received / total) * 100) : 0;
  if (percent !== lastPercent && percent % 10 === 0) console.log(`${percent}%`);
  lastPercent = percent;
});

await pipeline(body, createWriteStream(`${target}.part`));
renameSync(`${target}.part`, target); // only a complete file ever has the real name
console.log(`Saved ${target}`);
