import type { HywayEngine } from "../../HywayEngine.js";
import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayField } from "../../HywayField.js";
import { getParsedExpression } from "../../parsing/getParsedExpression.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import { getGameScope } from "../steps/getGameScope.js";
import { typeNames } from "../typeNames.js";
import { findCarriedParts } from "./findCarriedParts.js";
import type { HywayShown } from "./HywayShown.js";

type Found = Pick<HywayShown, "source" | "type" | "about">;

type FlatKind = "shape" | "shapes";

const FUNCTION = "%";
const CHOICE = "|";
const TYPE = "@";
/** The language whose number types the flat API is made of. */
const LANGUAGE = "rust";
/** How each kind crosses when the value may be nothing; a list that may be is `flat`. */
const OPTIONAL_KINDS = {
  plain: "optionalPlain",
  choice: "optionalChoice",
  shape: "optionalShape",
  shapes: null,
} as const;

/** The field the expression reads: of the state or the options, or of a value one holds. */
const findField = (game: HywayGame, source: HywayExpression): HywayField | undefined => {
  if (source.kind === "name") {
    return [...game.state.fields, ...game.options.fields].find(({ name }) => name === source.name);
  }
  const [owner] = source.kind === "call" ? source.inputs : [];
  if (source.kind !== "call" || owner === undefined) return undefined;
  const type = getTypeOf(getGameScope(game), owner);
  return game.items.get(type)?.fields.find(({ name }) => name === source.phrase);
};

const getAbout = (field: HywayField | undefined): string[] => {
  const about = field?.keys.about;
  return about === undefined ? [] : [about];
};

/** A field of the state, else of the options, else a function of the game, or a field of one. */
const findSource = (game: HywayGame, text: string): Found | null => {
  const source = getParsedExpression(text);
  const isField = [...game.state.fields, ...game.options.fields].some(({ name }) => name === text);
  const item = isField ? undefined : game.items.get(text);
  if (item !== undefined && item.kind !== FUNCTION) return null;
  const type = getTypeOf(getGameScope(game), source);
  if (type === "") return null;
  return { source, type, about: item?.description ?? getAbout(findField(game, source)) };
};

/** Whether the type is a shape one typed array can carry: its fields are all numbers of one kind. */
const isFlat = (game: HywayGame, type: string): boolean => {
  const item = game.items.get(type);
  const [first] = item?.fields ?? [];
  if (item?.kind !== TYPE || first === undefined || !typeNames.isNumber(first.type)) return false;
  return item.fields.every(
    (field) => field.type === first.type && field.keys[LANGUAGE] === first.keys[LANGUAGE],
  );
};

/** How a value of `type`, one that is always there, crosses; null when it cannot. */
const findPresentKind = (game: HywayGame, type: string): "plain" | "choice" | FlatKind | null => {
  if (typeNames.isNumber(type) || type === typeNames.yesOrNo) return "plain";
  if (game.items.get(type)?.kind === CHOICE) return "choice";
  if (!isFlat(game, typeNames.getItem(type))) return null;
  return typeNames.isList(type) ? "shapes" : "shape";
};

const findKind = (game: HywayGame, type: string): HywayShown["kind"] | null => {
  const present = findPresentKind(game, typeNames.getPresent(type));
  const kind = present !== null && typeNames.isOptional(type) ? OPTIONAL_KINDS[present] : present;
  return kind ?? (findCarriedParts(game, type) === null ? null : "flat");
};

/**
 * One value an engine gives, worked out from its line. Throws a RangeError when the game has
 * no such field or function, and for a type a flat API cannot carry yet.
 */
export function getShown(game: HywayGame, shown: HywayEngine["shows"][number]): HywayShown {
  const { name } = shown;
  const found = findSource(game, shown.source);
  if (found === null) {
    throw new RangeError(`hyway cannot find "${shown.source}" for the engine to show`);
  }
  const kind = findKind(game, found.type);
  if (kind === null) {
    throw new RangeError(`hyway cannot show "${name}", a ${found.type}, through an engine yet`);
  }
  const isShape = kind === "shape" || kind === "shapes" || kind === "optionalShape";
  const shape = isShape ? typeNames.getItem(typeNames.getPresent(found.type)) : "";
  return { name, kind, shape, ...found };
}
