import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayVocabulary } from "./HywayVocabulary.js";

const CHOICE = "|";
const OPTIONS = "*";
const STATE = "$";
const LIST = "list of ";
const TEXT = /\btext\b/;

const getFields = (items: readonly HywayItem[], kind: string): HywayItem["fields"] =>
  items.filter((item) => item.kind === kind).flatMap(({ fields }) => fields);

const getNames = (fields: HywayItem["fields"]): string[] => fields.map(({ name }) => name);

const isTextual = ({ inputs, provides, fields, kind }: HywayItem): boolean =>
  TEXT.test(provides ?? "") ||
  inputs.some(({ type }) => TEXT.test(type)) ||
  (kind !== CHOICE && fields.some(({ type }) => TEXT.test(type)));

/**
 * The vocabulary of the game whose own files, all but its page, are `files`, and of the
 * wrappings it may call. Throws a RangeError or a YamlError for a file that cannot be read.
 */
export function getHywayVocabulary(
  files: readonly string[],
  wrappings: readonly string[],
): HywayVocabulary {
  const own = files.flatMap((text) => getParsedHyway(text).items);
  const items = [...own, ...wrappings.flatMap((text) => getParsedHyway(text).items)];
  const state = getFields(own, STATE);
  return {
    names: new Set([...items.map(({ phrase }) => phrase), ...getNames(state)]),
    options: new Set(getNames(getFields(own, OPTIONS))),
    lists: new Set(getNames(state.filter(({ type }) => type.startsWith(LIST)))),
    words: new Set(getNames(getFields(items, CHOICE))),
    fields: new Map(items.map(({ phrase, fields }) => [phrase, new Set(getNames(fields))])),
    stateTypes: state.map(({ type }) => type),
    hasTexts: own.some(isTextual),
  };
}
