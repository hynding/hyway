import { findMappedType } from "../maps/findMappedType.js";
import { typeNames } from "../writing/typeNames.js";
import type { CheckedLanguage } from "./CheckedLanguage.js";
import { getOwnType } from "./getOwnType.js";

/** A type a wrapping presents, by the name the language gives it. */
const getNamedType = (type: string, { language, map, items }: CheckedLanguage): string => {
  const wrapped = items.get(type)?.wraps[language];
  return wrapped?.writtenAs ?? wrapped?.name ?? map.naming.type(type);
};

/** The hyway `type` as a library function in the checked language declares it. */
export function getDialectType(type: string, checked: CheckedLanguage): string {
  const getType = (part: string): string => getDialectType(part, checked);
  if (typeNames.isRule(type)) {
    const { taken, provides } = typeNames.getRule(type);
    return checked.dialect.getRuleType(taken.map(getType), getType(provides));
  }
  const mapped = findMappedType(type, checked.map, getType);
  if (mapped !== null) return mapped;
  return type.startsWith("<") ? getOwnType(type) : getNamedType(type, checked);
}
