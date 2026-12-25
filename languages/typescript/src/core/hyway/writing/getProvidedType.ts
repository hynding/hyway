import type { HywayItem } from "../HywayItem.js";
import { itemKinds } from "./itemKinds.js";
import { typeNames } from "./typeNames.js";

/** The type of what a call of `item` provides; "" when it provides nothing or there is no item. */
export function getProvidedType(item: HywayItem | undefined): string {
  if (item === undefined) return "";
  return itemKinds.isPredicate(item.kind) ? typeNames.yesOrNo : (item.provides ?? "");
}
