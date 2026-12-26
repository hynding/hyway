import { existsSync } from "fs";
import { dirname, join } from "path";

/** The nearest folder, `folder` or one above it, that holds a `hyway.yaml`; null when none does. */
export function findHywayRoot(folder: string): string | null {
  if (existsSync(join(folder, "hyway.yaml"))) return folder;
  const parent = dirname(folder);
  return parent === folder ? null : findHywayRoot(parent);
}
