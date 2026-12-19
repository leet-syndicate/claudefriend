// Builds the dictation engine. Windows limits paths to 260 characters and the GPU (Vulkan)
// shader build nests deeply, so the build runs on a short temporary drive letter that points
// CI lets CMake pick the newest Visual Studio on the runner.
// at the native/ folder (`subst`, no admin needed). Output still lands in native/b/Release.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const native = resolve("native");
const run = (command, args, cwd) => {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", shell: false });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed`);
};

const mapped = spawnSync("subst", [], { encoding: "utf8" }).stdout ?? "";
const letters = [..."ZYXWVUTSRQPONM"];
// Reuse our own mapping from an earlier run so CMake's cache keeps matching.
const ours = letters.find((l) =>
  mapped.toLowerCase().includes(`${l.toLowerCase()}:\\: => ${native.toLowerCase()}`),
);
const free = letters.find((l) => !existsSync(`${l}:\\`));
const letter = ours ?? free;
if (!letter) throw new Error("No free drive letter for the short build path");

if (!ours) run("subst", [`${letter}:`, native]);
try {
  const root = `${letter}:\\`;
  run(
    "cmake",
    [
      "-S",
      "dictation",
      "-B",
      "b",
      ...(process.env.CI ? [] : ["-G", "Visual Studio 17 2022"]),
      "-A",
      "x64",
    ],
    root,
  );
  run("cmake", ["--build", "b", "--config", "Release", "--parallel"], root);
  // The engine loads its compute backends (CPU variants, Vulkan GPU) from DLLs beside the exe.
  // Skip DLLs already there and unchanged (a running engine keeps them locked).
  cpSync(resolve(native, "b", "bin", "Release"), resolve(native, "b", "Release"), {
    recursive: true,
    filter: (from, to) =>
      statSync(from).isDirectory() ||
      !existsSync(to) ||
      statSync(from).size !== statSync(to).size,
  });
} finally {
  if (!ours) spawnSync("subst", [`${letter}:`, "/d"]);
}
