import type { CheckedLanguage } from "./checking/CheckedLanguage.js";
import { getDeclaredCode } from "./checking/getDeclaredCode.js";
import { getFunctionProblems } from "./checking/getFunctionProblems.js";
import { getTypeProblems } from "./checking/getTypeProblems.js";
import type { HywayDialect } from "./checking/HywayDialect.js";
import { rustDialect } from "./checking/rustDialect.js";
import { typeScriptDialect } from "./checking/typeScriptDialect.js";
import { getParsedHyway } from "./getParsedHyway.js";
import type { HywayExport } from "./HywayExport.js";
import type { HywayItem } from "./HywayItem.js";
import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getHywayMap } from "./maps/getHywayMap.js";

const LANGUAGES: readonly HywayLanguage[] = ["typescript", "rust"];
const DIALECTS: Readonly<Record<HywayLanguage, HywayDialect>> = {
  typescript: typeScriptDialect,
  rust: rustDialect,
};
const FUNCTION_KINDS = "%?";
const LANGUAGE_LINE = /^ {4,}In (?:typescript|rust)\b.*$/gm;
const KNOWN = /^In \w+, (?:(?:equal by )?\S+ from \S+|(?:written|called) as .+)$/;
const NOTHING_WRAPPED = 'it wraps no export: no line says "In <language>, <export> from <module>"';

/** The source of the file that declares `name` in the library's `module`, or null when the module does not export it. */
type FindSource = (language: HywayLanguage, module: string, name: string) => string | null;

/** The lines that start as a language's own, but say nothing the reader knows; it passes over them. */
const getUnreadLines = (text: string): string[] =>
  (text.match(LANGUAGE_LINE) ?? []).map((line) => line.trim()).filter((line) => !KNOWN.test(line));

/** Every export a wrapping names: its own, the one that compares two values and what its call names beside it. */
const getNamedExports = ({ name, module, equalBy, alsoImported }: HywayExport) =>
  [{ name, module }, { name: equalBy ?? "", module }, ...alsoImported].filter(
    (named) => named.name !== "",
  );

const getLanguageProblems = (
  item: HywayItem,
  checked: CheckedLanguage,
  findSource: FindSource,
): string[] => {
  const { language } = checked;
  const wrapped = item.wraps[language];
  if (wrapped === undefined) return [];
  const { name, module } = wrapped;
  const missing = getNamedExports(wrapped)
    .filter((wanted) => findSource(language, wanted.module, wanted.name) === null)
    .map((wanted) => `${wanted.module} has no ${wanted.name}`);
  // What the language's own words say (`() => number`) has nothing to look up.
  const source = name === "" ? null : findSource(language, module, name);
  if (source === null) return missing;
  const code = getDeclaredCode(source);
  const found = FUNCTION_KINDS.includes(item.kind)
    ? getFunctionProblems({ item, wrapped, checked }, code)
    : getTypeProblems(item, checked, code);
  return [...missing, ...found];
};

/**
 * Where each of the `wrappings`, the texts of all a project has, parts ways with the library
 * exports it names: a list of sentences per wrapping, in the same order, each headed by its
 * language. Says of an export that it is not there, that its inputs have another number,
 * name, order or type, that its call leaves out a borrow, and that it gives something else
 * or holds other fields or words. It reads declarations and does not compile them, so what a
 * `called as` line does beyond handing over the inputs is not checked. `maps` are the texts of
 * the languages' maps. Throws a RangeError for a map hyway cannot use, and a YamlError for a
 * map or fields that are not YAML.
 */
export function getHywayWrappingProblems(
  wrappings: readonly string[],
  maps: HywaySources["maps"],
  findSource: FindSource,
): string[][] {
  const files = wrappings.map((text) => getParsedHyway(text).items);
  const items = new Map(files.flat().map((item) => [item.phrase, item]));
  const checkedLanguages = LANGUAGES.map((language) => ({
    language,
    map: getHywayMap(maps[language], language),
    dialect: DIALECTS[language],
    items,
  }));
  const getItemProblems = (item: HywayItem): string[] =>
    checkedLanguages.flatMap((checked) =>
      getLanguageProblems(item, checked, findSource).map(
        (problem) => `${checked.language}: ${problem}`,
      ),
    );
  return wrappings.map((text, index) => {
    const wrapped = files[index] ?? [];
    const unread = getUnreadLines(text).map((line) => `hyway cannot read "${line}"`);
    const isEmpty = wrapped.some(({ wraps }) => Object.keys(wraps).length === 0);
    const empty = isEmpty && unread.length === 0 ? [NOTHING_WRAPPED] : [];
    return [...unread, ...empty, ...wrapped.flatMap(getItemProblems)];
  });
}
