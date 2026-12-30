import type { HywayProblem } from "hyway/core";

/** Where a problem is, as `movement.hyway:62`. */
export function getProblemPlace({ path, line }: HywayProblem): string {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return line === null ? name : `${name}:${line}`;
}
