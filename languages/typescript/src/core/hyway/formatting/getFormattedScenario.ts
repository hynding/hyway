import { MARKDOWN_CODE_INDENT } from "../../data-formats/markdown/constants/index.js";

const INDENT = /^ */;
const TEXT_MARK = /^(?:"""|```)/;

const getDepth = (line: string): number => (INDENT.exec(line)?.[0] ?? "").length;

/**
 * Scenarios with each level four spaces deeper than the one above it, one blank line where
 * there are more, and no spaces at a line's end. A text between `"""` lines moves with them and
 * is otherwise kept.
 */
export function getFormattedScenario(text: string): string {
  const written: string[] = [];
  let depths: number[] = [];
  let shift: number | null = null;
  for (const line of text.split("\n")) {
    const said = line.trim();
    const isMark = TEXT_MARK.test(said);
    if (shift !== null) {
      const moved = " ".repeat(Math.max(0, getDepth(line) + shift)) + line.trimStart();
      written.push(line === "" ? "" : moved);
      if (isMark) shift = null;
    } else if (said !== "") {
      const depth = getDepth(line);
      depths = [...depths.filter((above) => above < depth), depth];
      const indent = MARKDOWN_CODE_INDENT.repeat(depths.length - 1);
      written.push(`${indent}${said}`);
      if (isMark) shift = indent.length - depth;
    } else if (written.at(-1) !== "") {
      written.push("");
    }
  }
  return written.join("\n");
}
