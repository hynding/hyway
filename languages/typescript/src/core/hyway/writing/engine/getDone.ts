import type { HywayEngine } from "../../HywayEngine.js";
import type { HywayItem } from "../../HywayItem.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { isEventful } from "../isEventful.js";
import { itemKinds } from "../itemKinds.js";
import { typeNames } from "../typeNames.js";
import { getShapeNumbers } from "./getShapeNumbers.js";
import type { HywayDone } from "./HywayDone.js";

type Input = HywayDone["inputs"][number];
type ItemInput = HywayItem["inputs"][number];

const CHOICE = "|";

const getRefusal = (input: string, source: string): RangeError =>
  new RangeError(`hyway cannot give "${input}" to "${source}" through an engine yet`);

/** What the engine gives as the input, or null when it has no way to. */
const findInput = (game: HywayGame, input: ItemInput, randomType: string): Input | null => {
  const numbers: Input["numbers"] = [];
  if (input.name === game.options.phrase) return { ...input, kind: "options", numbers };
  if (randomType !== "" && input.type === randomType) return { ...input, kind: "random", numbers };
  if (typeNames.isNumber(input.type)) return { ...input, kind: "number", numbers };
  if (game.items.get(input.type)?.kind === CHOICE) return { ...input, kind: "choice", numbers };
  const parts = getShapeNumbers(game, input.type);
  return parts === null ? null : { ...input, kind: "shape", numbers: parts };
};

/**
 * One line of the engine's `does`, worked out; `randomType` is the type of the game's
 * random, "" when it has none. Throws a RangeError when the game has no such item, when it
 * is not one that gives a state, and for an input the engine has no way to give: anything
 * but the options, the random, numbers, shapes of numbers and one choice.
 */
export function getDone(
  game: HywayGame,
  done: HywayEngine["does"][number],
  randomType: string,
): HywayDone {
  const { name, source } = done;
  const item = getFound(game.items.get(source), `an item called "${source}"`);
  if (!itemKinds.isStateful(item.kind)) {
    throw new RangeError(`hyway cannot do "${source}" through an engine: it is not a transition`);
  }
  const inputs = item.inputs.map((input): Input => {
    const found = findInput(game, input, randomType);
    if (found === null) throw getRefusal(input.name, source);
    return found;
  });
  const [, second] = inputs.filter((input) => input.kind === "choice");
  if (second !== undefined) throw getRefusal(second.name, source);
  const hasEvents = isEventful(game.items, source);
  return {
    name,
    item,
    inputs,
    isStarting: itemKinds.isCreation(item.kind),
    isAnswering: item.provides === typeNames.yesOrNo && !hasEvents,
    isEventful: hasEvents,
    isReporting: hasEvents && game.file.engine?.isReporting === true,
  };
}
