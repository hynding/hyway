import { dirname, relative, sep } from "node:path";
import { findHywayRoot } from "hyway/node";
import type { HywayDocument } from "./HywayDocument.ts";

const GAME_FILE = /^(games\/[^/]+)\/hyway\//;

/** What the hyway file at `file` is part of; null when no folder above it holds a `hyway.yaml`. */
export function findHywayDocument(file: string): HywayDocument | null {
  const root = findHywayRoot(dirname(file));
  if (root === null) return null;
  const path = relative(root, file).split(sep).join("/");
  return { root, path, folder: GAME_FILE.exec(path)?.[1] ?? null };
}
