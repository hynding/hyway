import { MARKDOWN_CODE_INDENT } from "../../data-formats/markdown/constants/index.js";
import type { HywayLine } from "./HywayLine.js";

/** The lines of a tree, each level four spaces deeper than the one above it. */
export function getTreeLines(tree: readonly HywayLine[]): string[] {
  return tree.flatMap(({ text, inner }) => [
    text,
    ...getTreeLines(inner).map((line) => `${MARKDOWN_CODE_INDENT}${line}`),
  ]);
}
