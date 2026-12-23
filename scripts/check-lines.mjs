// Every code file stays under 100 lines. Configuration and data files don't count.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const MAX_LINES = 99;
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|rs|c|h|cpp|hpp|css|html|py|ps1|sh)$/;
const SKIP = /^plugin\/|\.config\.(js|mjs|cjs|ts)$/;

// Tracked and new files alike, so a local run sees what CI will.
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard"],
  {
    encoding: "utf8",
  },
)
  .split("\n")
  .filter((file) => CODE.test(file) && !SKIP.test(file) && existsSync(file));

const long = files
  .map((file) => [file, readFileSync(file, "utf8").trimEnd().split("\n").length])
  .filter(([, lines]) => lines > MAX_LINES);

for (const [file, lines] of long) console.error(`${file}: ${lines} lines`);
if (long.length || !files.length) {
  console.error(`Keep code files under ${MAX_LINES + 1} lines.`);
  process.exit(1);
}
console.log(`${files.length} code files, all under ${MAX_LINES + 1} lines.`);
