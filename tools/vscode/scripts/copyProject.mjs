import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

/** What hyway reads: a project's settings, its wrappings and its games' own files. */
const READ =
  /^(?:hyway\.yaml|languages(?:\/hyway(?:\/.*)?)?|games(?:\/[^/]+(?:\/hyway(?:\/.*)?)?)?)?$/;

/** Copies what hyway reads of the project at `root` into a folder of its own, for tests to change. */
export function copyProject(root) {
  const copy = mkdtempSync(join(tmpdir(), "hyway-vscode-"));
  const isRead = (source) => READ.test(relative(root, source).split(sep).join("/"));
  for (const name of ["hyway.yaml", "languages", "games"]) {
    cpSync(join(root, name), join(copy, name), { recursive: true, filter: isRead });
  }
  return copy;
}
