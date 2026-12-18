// Persistent JSON state for the overnight command center, kept in .overnight/ at the repo root.
// Writes go through a temp file and rename so a crash never leaves half a file behind.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function stateDir(root = process.env.OVERNIGHT_ROOT || process.cwd()) {
  return process.env.OVERNIGHT_DIR ? resolve(process.env.OVERNIGHT_DIR) : join(resolve(root), ".overnight");
}

export function readJson(file, fallback) {
  if (!existsSync(file)) return structuredClone(fallback);
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(`State file is not valid JSON: ${file}. Move it aside and run the command again.`);
  }
}

export function writeJsonAtomic(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(tmp, file);
}
