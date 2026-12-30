import type { HywayLine } from "./HywayLine.js";

const INDENT = /^ */;

const getDepth = (line: string): number => (INDENT.exec(line)?.[0] ?? "").length;

/** The lines of a block as a tree: a line holds the deeper lines after it, however deep they are. */
export function getLineTree(lines: readonly string[]): HywayLine[] {
  const tree: HywayLine[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    const rest = lines.slice(index + 1);
    const end = rest.findIndex((next) => getDepth(next) <= getDepth(line));
    const inner = end < 0 ? rest : rest.slice(0, end);
    tree.push({ text: line.trim(), inner: getLineTree(inner) });
    index += inner.length + 1;
  }
  return tree;
}
