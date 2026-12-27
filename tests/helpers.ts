import { rmSync } from "node:fs";

/** Windows can hold a closed database file briefly, so a failed delete is not a test failure. */
export function cleanup(dir: string) {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch {
    // The folder is in the system temp directory.
  }
}
