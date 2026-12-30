import type { HywayField } from "../HywayField.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayGame } from "./HywayGame.js";
import { isOpaqueRustType } from "./isOpaqueRustType.js";
import { typeNames } from "./typeNames.js";

type Fits = (field: HywayField) => boolean;

const LANGUAGE = "rust";
const EVENTS = "!";
/** The kinds whose fields a type holds when it has a field of that kind. */
const SHAPE_KINDS = "*$!@";
const TEXT = "text";
/** How Rust's own types that cannot be copied bit by bit start: a list, a deque, a text. */
const OWNING = /^(Vec|VecDeque|String)\b/;
/** Rust's numbers with a fraction, which are not equal to themselves when they are not a number. */
const FRACTION = /\bf(32|64)\b/;

const getBareType = (type: string): string => typeNames.getItem(typeNames.getPresent(type));

/** Whether every value the item holds fits, through the shapes it holds; one nobody can look into does not. */
const isEveryPart = (game: HywayGame, item: HywayItem, fits: Fits): boolean => {
  if (isOpaqueRustType(item)) return false;
  const fields = item.kind === EVENTS ? item.fields.flatMap((event) => event.fields) : item.fields;
  return fields.every((field) => {
    const held = game.items.get(getBareType(field.type));
    const isShape = held !== undefined && SHAPE_KINDS.includes(held.kind);
    return fits(field) && (!isShape || isEveryPart(game, held, fits));
  });
};

const isCopied: Fits = (field) =>
  !typeNames.isList(typeNames.getPresent(field.type)) &&
  getBareType(field.type) !== TEXT &&
  !OWNING.test(field.keys[LANGUAGE] ?? "");

const isAlwaysEqual: Fits = (field) =>
  getBareType(field.type) !== typeNames.number && !FRACTION.test(field.keys[LANGUAGE] ?? "");

/**
 * The traits Rust derives for a type the game defines: `Clone`, `Debug` and `PartialEq`
 * always, `Copy` when it holds no list or text, and `Eq` when it holds no number with a
 * fraction. A wrapped type is judged by the fields its wrapping lists, and one that lists
 * none is taken to be neither.
 */
export function getRustDerives(game: HywayGame, item: HywayItem): string[] {
  return [
    "Clone",
    ...(isEveryPart(game, item, isCopied) ? ["Copy"] : []),
    "Debug",
    "PartialEq",
    ...(isEveryPart(game, item, isAlwaysEqual) ? ["Eq"] : []),
  ];
}
