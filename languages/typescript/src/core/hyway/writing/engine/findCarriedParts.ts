import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";

const CHOICE = "|";
const SHAPE = "@";

/**
 * The choices and shapes a value of the type is made of, inner ones first; null when no flat
 * array carries it: a text, or a shape that holds one.
 */
export function findCarriedParts(game: HywayGame, type: string): HywayItem[] | null {
  if (typeNames.isNumber(type) || type === typeNames.yesOrNo) return [];
  if (typeNames.isOptional(type)) return findCarriedParts(game, typeNames.getPresent(type));
  if (typeNames.isList(type)) return findCarriedParts(game, typeNames.getItem(type));
  const item = game.items.get(type);
  return item === undefined ? null : findItemParts(game, item);
}

/** A choice alone, or a shape after the choices and shapes its fields are made of. */
function findItemParts(game: HywayGame, item: HywayItem): HywayItem[] | null {
  if (item.kind === CHOICE) return [item];
  if (item.kind !== SHAPE || item.fields.length === 0) return null;
  const parts = item.fields.map((field) => findCarriedParts(game, field.type));
  return parts.includes(null) ? null : [...parts.flatMap((part) => part ?? []), item];
}
