import type { HywayExport } from "../HywayExport.js";
import { getCaptures } from "./getCaptures.js";

type Wraps = Map<string, HywayExport>;

const REACHED = /^In (\w+), (\S+) from (\S+)$/;
const EQUAL_BY = /^In (\w+), equal by (\S+) from \S+$/;
const CALLED_AS = /^called as (.+)$/;
const PROVIDING = /^providing (.+)$/;

/** Reads `In language, export from module`; the language it names, or null for another line. */
const readExport = (wraps: Wraps, line: string): string | null => {
  const [language = "", name = "", module = ""] = getCaptures(REACHED, line) ?? [];
  if (language === "") return null;
  wraps.set(language, { name, module, calledAs: null, provides: null, equalBy: null });
  return language;
};

/** Reads `In language, equal by export from module` onto that language's export. */
const readEquality = (wraps: Wraps, line: string): void => {
  const [language = "", equalBy = ""] = getCaptures(EQUAL_BY, line) ?? [];
  const wrapped = wraps.get(language);
  if (wrapped !== undefined) wraps.set(language, { ...wrapped, equalBy });
};

/** Reads `called as code` and `providing type` onto the export of the language named last. */
const readCall = (wraps: Wraps, language: string, line: string): void => {
  const [calledAs = ""] = getCaptures(CALLED_AS, line) ?? [];
  const [provides = ""] = getCaptures(PROVIDING, line) ?? [];
  const wrapped = wraps.get(language);
  if (wrapped === undefined) return;
  if (calledAs !== "") wraps.set(language, { ...wrapped, calledAs });
  if (provides !== "") wraps.set(language, { ...wrapped, provides });
};

/**
 * Reads the lines under `Wraps`: one export per language, with its `called as`, `providing`
 * and `equal by` lines if any. The other lines (`because`, `written as`) say nothing a call needs.
 */
export function getParsedWraps(lines: readonly string[]): Record<string, HywayExport> {
  const wraps: Wraps = new Map();
  let latest = "";
  for (const line of lines.map((indented) => indented.trim())) {
    latest = readExport(wraps, line) ?? latest;
    readEquality(wraps, line);
    readCall(wraps, latest, line);
  }
  return Object.fromEntries(wraps);
}
