import { YamlError } from "../../data-formats/yaml/YamlError.js";
import { getHywayOutline } from "../getHywayOutline.js";
import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayFile } from "../HywayFile.js";
import type { HywayProblem } from "../HywayProblem.js";
import type { HywayStepLine } from "../HywayStepLine.js";
import type { HywayWrittenFile } from "../HywayWrittenFile.js";
import { getAllSentences } from "../writing/getAllSentences.js";
import { findQuotedLine } from "./findQuotedLine.js";
import { findThrownProblem } from "./findThrownProblem.js";

type Found = Omit<HywayProblem, "path">;

const LEADING_WORD = /^(?:Then|And) /;

const getUnknownLines = (lines: readonly HywayStepLine[]): string[] =>
  lines.flatMap((line) => {
    if (line.kind === "each") return getUnknownLines(line.lines);
    return line.kind === "unknown" ? [line.text] : [];
  });

/** The sentences of the file that the reader kept without knowing them, as they are written. */
const getUnknownTexts = ({ items, board, steps }: HywayFile): ReadonlySet<string> => {
  const sentences = [...items.flatMap((item) => item.sentences), ...board];
  const unknown = getAllSentences(sentences).filter(({ kind }) => kind === "unknown");
  return new Set([
    ...unknown.map(({ text }) => text.trim()),
    ...steps.flatMap(({ lines }) => getUnknownLines(lines)),
  ]);
};

const getUnknownProblems = (text: string): Found[] => {
  const unknown = getUnknownTexts(getParsedHyway(text));
  if (unknown.size === 0) return [];
  return text.split("\n").flatMap((line, index) => {
    const said = line.trim();
    const sentence = [said, said.replace(LEADING_WORD, "")].find((each) => unknown.has(each));
    if (sentence === undefined) return [];
    return [{ line: index + 1, message: `hyway cannot read this sentence yet: "${sentence}"` }];
  });
};

/** Where each run of lines with no blank line between them starts, by index, and its text. */
const getChunks = (lines: readonly string[]): { start: number; text: string }[] =>
  lines.flatMap((line, start) => {
    if (line.trim() === "" || (lines[start - 1] ?? "").trim() !== "") return [];
    const length = lines.slice(start).findIndex((next) => next.trim() === "");
    return [
      { start, text: lines.slice(start, length < 0 ? undefined : start + length).join("\n") },
    ];
  });

/** The line of a chunk that an error is about: the one a YAML error counts to, or the one it quotes. */
const getErrorLine = (error: Error, chunk: string): number => {
  const lines = chunk.split("\n");
  if (error instanceof YamlError) return Math.min(error.line, lines.length) - 1;
  return findQuotedLine(error.message, lines) ?? 0;
};

/** The problem of a file that cannot be read: the first chunk that cannot be read under its heading. */
const getUnreadable = (text: string, thrown: Error): Found => {
  const lines = text.split("\n");
  const headings = getHywayOutline(text);
  for (const { start, text: chunk } of getChunks(lines)) {
    const above = headings.filter(({ line }) => line <= start).at(-1);
    const heading = above === undefined ? "" : (lines[above.line - 1] ?? "");
    const error = findThrownProblem(() => getParsedHyway(`${heading}\n\n${chunk}\n`));
    if (error !== null) {
      const message = error instanceof YamlError ? error.reason : error.message;
      return { line: start + getErrorLine(error, chunk) + 1, message };
    }
  }
  return { line: null, message: thrown.message };
};

/** What keeps a hyway file from being read: where its fields go wrong, or each sentence hyway does not know. */
export function getReadingProblems({ path, text }: HywayWrittenFile): HywayProblem[] {
  const thrown = findThrownProblem(() => getParsedHyway(text));
  const found = thrown === null ? getUnknownProblems(text) : [getUnreadable(text, thrown)];
  return found.map((problem) => ({ path, ...problem }));
}
