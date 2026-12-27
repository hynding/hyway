import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import { builtInTypes } from "../writing/builtInTypes.js";
import { typeNames } from "../writing/typeNames.js";
import type { CheckedLanguage } from "./CheckedLanguage.js";
import { getOwnType } from "./getOwnType.js";

/** A built-in type, or one a wrapping presents, by the name the language gives it. */
const getNamedType = (type: string, { language, items }: CheckedLanguage): string => {
  const wrapped = items.get(type)?.wraps[language];
  return builtInTypes[language][type] ?? wrapped?.writtenAs ?? wrapped?.name ?? toPascalCase(type);
};

/** The hyway `type` as a library function in the checked language declares it. */
export function getDialectType(type: string, checked: CheckedLanguage): string {
  const { dialect } = checked;
  const getType = (part: string): string => getDialectType(part, checked);
  if (typeNames.isRule(type)) {
    const { taken, provides } = typeNames.getRule(type);
    return dialect.getRuleType(taken.map(getType), getType(provides));
  }
  if (typeNames.isOptional(type)) {
    return dialect.getOptionalType(getType(typeNames.getPresent(type)));
  }
  if (typeNames.isList(type)) return dialect.getListType(getType(typeNames.getItem(type)));
  if (type.startsWith("<")) return getOwnType(type);
  return getNamedType(type, checked);
}
