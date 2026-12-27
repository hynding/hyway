import type { HywayItem } from "../HywayItem.js";
import type { CheckedLanguage } from "./CheckedLanguage.js";
import { getDialectType } from "./getDialectType.js";

const CHOICE = "|";
const SEPARATOR = ", ";

/** What the wrapping's type holds, as its language declares it: the words of a choice, else its fields. */
const getMembers = (item: HywayItem, checked: CheckedLanguage): string[] => {
  const { dialect, language } = checked;
  if (item.kind === CHOICE) return item.fields.map(dialect.getWordText);
  return item.fields.map((field) =>
    dialect.getFieldText(field.name, field.keys[language] ?? getDialectType(field.type, checked)),
  );
};

/**
 * Where a wrapped type and its declaration in `code` part ways: its fields or its words, in
 * order. A type whose wrapping lists none, such as a trait, only has to be there.
 */
export function getTypeProblems(item: HywayItem, checked: CheckedLanguage, code: string): string[] {
  const name = item.wraps[checked.language]?.name ?? "";
  if (item.fields.length === 0) return [];
  const isChoice = item.kind === CHOICE;
  const { findWords, findFields } = checked.dialect;
  const declared = (isChoice ? findWords : findFields)(code, name);
  if (declared === null) {
    return [`${name} is not declared as a type with ${isChoice ? "words" : "fields"}`];
  }
  const expected = getMembers(item, checked).join(SEPARATOR);
  const actual = declared.join(SEPARATOR);
  return actual === expected ? [] : [`${name} holds ${actual}, not ${expected}`];
}
