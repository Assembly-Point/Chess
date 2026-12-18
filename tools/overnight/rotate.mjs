// Log rotation guard for .overnight/*.log. Keeps the directory from growing without bound during long runs.
// Only touches files named *.log directly inside the state dir; never recurses or deletes anything else.
import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

export const DEFAULT_MAX_BYTES = 1024 * 1024;
export const DEFAULT_KEEP = 3;

// Shifts path -> path.1 -> path.2 ... and drops the oldest. Returns true when it rotated.
export function rotateFile(path, { maxBytes = DEFAULT_MAX_BYTES, keep = DEFAULT_KEEP } = {}) {
  if (!existsSync(path)) return false;
  if (statSync(path).size <= maxBytes) return false;
  const oldest = `${path}.${keep}`;
  if (existsSync(oldest)) unlinkSync(oldest);
  for (let i = keep - 1; i >= 1; i--) {
    const from = `${path}.${i}`;
    if (existsSync(from)) renameSync(from, `${path}.${i + 1}`);
  }
  renameSync(path, `${path}.1`);
  return true;
}

export function rotateLogs(dir, options = {}) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".log"))
    .filter((f) => rotateFile(join(dir, f), options))
    .map((f) => f);
}
