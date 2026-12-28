import { typeNames } from "../writing/typeNames.js";
import { getFilledTemplate } from "./getFilledTemplate.js";
import type { HywayMap } from "./HywayMap.js";

const ITEM = "{item}";

/** A list of items of the type `item`, in parentheses where words follow a type of several. */
const getListType = (template: string, item: string): string => {
  const isFollowed = template.startsWith(ITEM) && item.includes(" ");
  return getFilledTemplate(template, { item: isFollowed ? `(${item})` : item });
};

/**
 * What the map calls one of hyway's own types: a number, `yes or no`, `text`, a list or
 * something that may be nothing. `getTypeName` names the type inside those two. Null for any
 * other type.
 */
export function findMappedType(
  type: string,
  { types }: HywayMap,
  getTypeName: (type: string) => string,
): string | null {
  if (typeNames.isOptional(type)) {
    const present = getTypeName(typeNames.getPresent(type));
    return getFilledTemplate(types["{type} or nothing"], { type: present });
  }
  if (typeNames.isList(type)) {
    return getListType(types["list of {item}"], getTypeName(typeNames.getItem(type)));
  }
  const plainTypes: Partial<Record<string, string>> = types;
  return plainTypes[type] ?? null;
}
