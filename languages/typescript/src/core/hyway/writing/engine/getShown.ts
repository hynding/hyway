import type { HywayEngine } from "../../HywayEngine.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import type { HywayShown } from "./HywayShown.js";

type Found = Pick<HywayShown, "owner" | "type" | "about">;

const FUNCTION = "%";
const CHOICE = "|";
const TYPE = "@";

/** Where the source is: a field of the state, else of the options, else a function of the game. */
const findSource = (game: HywayGame, source: string): Found | null => {
  const owners = [
    { owner: "state", fields: game.state.fields },
    { owner: "options", fields: game.options.fields },
  ] as const;
  for (const { owner, fields } of owners) {
    const field = fields.find((candidate) => candidate.name === source);
    if (field !== undefined) return { owner, type: field.type, about: field.keys.about ?? "" };
  }
  const item = game.items.get(source);
  if (item?.kind !== FUNCTION || item.provides === null) return null;
  return { owner: "item", type: item.provides, about: "" };
};

/** Whether the type is a shape a flat API can carry: a type whose fields are all numbers. */
const isFlat = (game: HywayGame, type: string): boolean => {
  const item = game.items.get(type);
  if (item?.kind !== TYPE || item.fields.length === 0) return false;
  return item.fields.every((field) => typeNames.isNumber(field.type));
};

const findKind = (game: HywayGame, type: string): HywayShown["kind"] | null => {
  if (typeNames.isNumber(type) || type === typeNames.yesOrNo) return "plain";
  if (game.items.get(type)?.kind === CHOICE) return "choice";
  const present = typeNames.getPresent(type);
  if (!isFlat(game, typeNames.getItem(present))) return null;
  if (typeNames.isList(present)) return typeNames.isOptional(type) ? null : "shapes";
  return typeNames.isOptional(type) ? "optionalShape" : "shape";
};

/**
 * One line of an engine's `shows`, worked out. Throws a RangeError when the game has no
 * such field or function, and for a type a flat API cannot carry yet.
 */
export function getShown(game: HywayGame, shown: HywayEngine["shows"][number]): HywayShown {
  const { name, source } = shown;
  const found = findSource(game, source);
  if (found === null) throw new RangeError(`hyway cannot find "${source}" for the engine to show`);
  const kind = findKind(game, found.type);
  if (kind === null) {
    throw new RangeError(`hyway cannot show "${name}", a ${found.type}, through an engine yet`);
  }
  const shape =
    kind === "plain" || kind === "choice"
      ? ""
      : typeNames.getItem(typeNames.getPresent(found.type));
  return { name, source, kind, shape, ...found };
}
