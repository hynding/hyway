import type { HywayHeading } from "./HywayHeading.js";
import { getCaptures } from "./parsing/getCaptures.js";
import { getParsedHeading } from "./parsing/getParsedHeading.js";

const HEADING = /^(#{1,2}) (.+?)\s*$/;
const FRONT_MATTER_MARK = "---";

/** How many of the first lines are front matter, where `#` starts a comment. */
const getFrontMatterLength = (lines: readonly string[]): number =>
  lines[0] === FRONT_MATTER_MARK ? lines.indexOf(FRONT_MATTER_MARK, 1) + 1 : 0;

/** The headings of a hyway file, in order: its title, its items and its sections. */
export function getHywayOutline(text: string): HywayHeading[] {
  const lines = text.split("\n");
  const start = getFrontMatterLength(lines);
  return lines.slice(start).flatMap((line, index) => {
    const [marks = "", said = ""] = getCaptures(HEADING, line) ?? [];
    if (marks === "") return [];
    const { phrase, kind } = getParsedHeading(said);
    return [{ phrase, kind, level: marks.length, line: start + index + 1 }];
  });
}
