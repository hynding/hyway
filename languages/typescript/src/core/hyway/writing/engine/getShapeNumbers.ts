import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import type { HywayShapeNumber } from "./HywayShapeNumber.js";

const SHAPE = "@";

/**
 * The numbers a shape is made of, field by field and those of an inner shape in its place;
 * null for any other type, and for a shape that holds anything but numbers.
 */
export function getShapeNumbers(game: HywayGame, type: string): HywayShapeNumber[] | null {
  const item = game.items.get(type);
  if (item?.kind !== SHAPE || item.fields.length === 0) return null;
  const numbers = item.fields.map((field): HywayShapeNumber[] | null => {
    if (typeNames.isNumber(field.type)) return [{ path: [field.name], owner: type }];
    const inner = getShapeNumbers(game, field.type);
    return inner?.map(({ path, owner }) => ({ path: [field.name, ...path], owner })) ?? null;
  });
  return numbers.includes(null) ? null : numbers.flatMap((part) => part ?? []);
}
