import { existsSync, readdirSync } from "fs";

const EXTENSION = ".hyway";

/** The hyway files under `folder`, at any depth, in the order of their paths; none when it is not there. */
export function getHywayFileNames(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(EXTENSION))
    .sort();
}
