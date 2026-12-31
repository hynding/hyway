import type { HywayExport } from "../HywayExport.js";
import { getPlainCaptures } from "./getPlainCaptures.js";

type Wraps = Map<string, HywayExport>;

const REACHED = /^In (\w+), (\S+) from (\S+)$/;
const EQUAL_BY = /^In (\w+), equal by (\S+) from \S+$/;
const OWN_TYPE = /^In (\w+), written as (.+)$/;
const OWN_CALL = /^In (\w+), called as (.+)$/;
const WRITTEN_AS = /^written as (.+)$/;
const CALLED_AS = /^called as (.+)$/;
const PROVIDING = /^providing (.+)$/;
const ALSO_IMPORTING = /^also importing (\S+) from (\S+)$/;
const TAKING = /^taking _([^_]+)_ as (.+)$/;

const getExport = (name: string, module: string): HywayExport => ({
  name,
  module,
  writtenAs: null,
  calledAs: null,
  provides: null,
  taking: {},
  equalBy: null,
  alsoImported: [],
});

/** Reads `In language, export from module`; the language it names, or null for another line. */
const readExport = (wraps: Wraps, line: string): string | null => {
  const [language = "", name = "", module = ""] = getPlainCaptures(REACHED, line) ?? [];
  if (language === "") return null;
  wraps.set(language, getExport(name, module));
  return language;
};

/**
 * Reads `In language, written as type`, for a type with nothing to import; the language it
 * names, or null for another line.
 */
const readOwnType = (wraps: Wraps, line: string): string | null => {
  const [language = "", writtenAs = ""] = getPlainCaptures(OWN_TYPE, line) ?? [];
  if (language === "") return null;
  wraps.set(language, { ...getExport("", ""), writtenAs });
  return language;
};

/**
 * Reads `In language, called as code`, for what the language's own syntax does with nothing to
 * import; the language it names, or null for another line.
 */
const readOwnCall = (wraps: Wraps, line: string): string | null => {
  const [language = "", calledAs = ""] = getPlainCaptures(OWN_CALL, line) ?? [];
  if (language === "") return null;
  wraps.set(language, { ...getExport("", ""), calledAs });
  return language;
};

/** Reads `written as type` onto the export of the language named last. */
const readWrittenAs = (wraps: Wraps, language: string, line: string): void => {
  const [writtenAs = ""] = getPlainCaptures(WRITTEN_AS, line) ?? [];
  const wrapped = wraps.get(language);
  if (writtenAs !== "" && wrapped !== undefined) wraps.set(language, { ...wrapped, writtenAs });
};

/** Reads `In language, equal by export from module` onto that language's export. */
const readEquality = (wraps: Wraps, line: string): void => {
  const [language = "", equalBy = ""] = getPlainCaptures(EQUAL_BY, line) ?? [];
  const wrapped = wraps.get(language);
  if (wrapped !== undefined) wraps.set(language, { ...wrapped, equalBy });
};

/** Reads `called as code` and `providing type` onto the export of the language named last. */
const readCall = (wraps: Wraps, language: string, line: string): void => {
  const [calledAs = ""] = getPlainCaptures(CALLED_AS, line) ?? [];
  const [provides = ""] = getPlainCaptures(PROVIDING, line) ?? [];
  const wrapped = wraps.get(language);
  if (wrapped === undefined) return;
  if (calledAs !== "") wraps.set(language, { ...wrapped, calledAs });
  if (provides !== "") wraps.set(language, { ...wrapped, provides });
};

/** Reads `taking _input_ as type` onto the export of the language named last. */
const readTaking = (wraps: Wraps, language: string, line: string): void => {
  const [input = "", type = ""] = getPlainCaptures(TAKING, line) ?? [];
  const wrapped = wraps.get(language);
  if (input === "" || wrapped === undefined) return;
  wraps.set(language, { ...wrapped, taking: { ...wrapped.taking, [input]: type } });
};

/** Reads `also importing name from module` onto the export of the language named last. */
const readAlsoImported = (wraps: Wraps, language: string, line: string): void => {
  const [name = "", module = ""] = getPlainCaptures(ALSO_IMPORTING, line) ?? [];
  const wrapped = wraps.get(language);
  if (name === "" || wrapped === undefined) return;
  wraps.set(language, { ...wrapped, alsoImported: [...wrapped.alsoImported, { name, module }] });
};

/**
 * Reads the lines under `Wraps`: one export per language, with its `called as`, `providing`,
 * `taking`, `written as`, `equal by` and `also importing` lines if any. A `because` line says nothing code needs.
 */
export function getParsedWraps(lines: readonly string[]): Record<string, HywayExport> {
  const wraps: Wraps = new Map();
  let latest = "";
  for (const line of lines.map((indented) => indented.trim())) {
    latest =
      readExport(wraps, line) ?? readOwnType(wraps, line) ?? readOwnCall(wraps, line) ?? latest;
    readEquality(wraps, line);
    readCall(wraps, latest, line);
    readTaking(wraps, latest, line);
    readWrittenAs(wraps, latest, line);
    readAlsoImported(wraps, latest, line);
  }
  return Object.fromEntries(wraps);
}
