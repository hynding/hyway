import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayGame } from "../HywayGame.js";
import { itemKinds } from "../itemKinds.js";

/**
 * The digits of a number written out, or of one of the game's constants, for what a page has to
 * know before it runs. Null for anything else.
 */
export function getDigits({ items }: HywayGame, value: HywayExpression): string | null {
  if (value.kind === "number") return value.text;
  const item = value.kind === "name" ? items.get(value.name) : undefined;
  return item !== undefined && itemKinds.isConstant(item.kind) ? item.value : null;
}
