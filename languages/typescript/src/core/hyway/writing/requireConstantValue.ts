import type { HywayExpression } from "../HywayExpression.js";
import { getInnerExpressions } from "./getInnerExpressions.js";
import type { HywayGame } from "./HywayGame.js";
import { itemKinds } from "./itemKinds.js";

/** What a constant's value is checked against: its own phrase, and those not written yet where it is. */
interface ConstantPlace {
  readonly phrase: string;
  /** The constant itself and those after it, which it cannot read. */
  readonly later: ReadonlySet<string>;
}

const CHOICE = "|";
const WORDS: ReadonlySet<string> = new Set(["yes", "no", "nothing"]);
/** The values that are worked out of others, each of which has to be known too. */
const WORKED_KINDS: ReadonlySet<string> = new Set(["math", "negate", "make"]);

const isChoiceWord = ({ items }: HywayGame, name: string): boolean =>
  [...items.values()].some(
    ({ kind, fields }) => kind === CHOICE && fields.some((word) => word.name === name),
  );

/** Whether a name stands for the same value in every game: a word, or a constant written before. */
const isKnown = (game: HywayGame, name: string, { later }: ConstantPlace): boolean => {
  if (WORDS.has(name) || isChoiceWord(game, name)) return true;
  return itemKinds.isConstant(game.items.get(name)?.kind ?? "") && !later.has(name);
};

/** Whether the expression is a part of another value: `x of middle`. */
const isPart = ({ items }: HywayGame, expression: HywayExpression): boolean =>
  expression.kind === "call" && expression.inputs.length === 1 && !items.has(expression.phrase);

/**
 * Throws a RangeError for a constant's value that is not known before a game runs: one that reads
 * anything but digits, words and the constants above it, or that calls a function.
 */
export function requireConstantValue(
  game: HywayGame,
  value: HywayExpression,
  place: ConstantPlace,
): void {
  const { phrase } = place;
  if (value.kind === "number") return;
  if (value.kind === "name") {
    if (isKnown(game, value.name, place)) return;
    throw new RangeError(`hyway cannot find a constant called "${value.name}" above "${phrase}"`);
  }
  if (!WORKED_KINDS.has(value.kind) && !isPart(game, value)) {
    throw new RangeError(
      `hyway cannot write "${phrase}": a constant holds numbers, words, shapes and other constants`,
    );
  }
  for (const inner of getInnerExpressions(value)) requireConstantValue(game, inner, place);
}
