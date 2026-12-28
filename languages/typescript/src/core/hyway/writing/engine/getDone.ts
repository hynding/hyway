import type { HywayEngine } from "../../HywayEngine.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { isEventful } from "../isEventful.js";
import { itemKinds } from "../itemKinds.js";
import { typeNames } from "../typeNames.js";
import type { HywayDone } from "./HywayDone.js";

type Input = HywayDone["inputs"][number];

const CHOICE = "|";

/**
 * One line of the engine's `does`, worked out; `randomType` is the type of the game's
 * random, "" when it has none. Throws a RangeError when the game has no such item, when it
 * is not one that gives a state, and for an input the engine has no way to give: anything
 * but the options, the random, numbers and one choice.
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
  const findKind = (input: Input | { name: string; type: string }): Input["kind"] | null => {
    if (input.name === game.options.phrase) return "options";
    if (randomType !== "" && input.type === randomType) return "random";
    if (typeNames.isNumber(input.type)) return "number";
    return game.items.get(input.type)?.kind === CHOICE ? "choice" : null;
  };
  const inputs = item.inputs.map((input): Input => {
    const kind = findKind(input);
    if (kind === null) {
      throw new RangeError(
        `hyway cannot give "${input.name}" to "${source}" through an engine yet`,
      );
    }
    return { ...input, kind };
  });
  const [, second] = inputs.filter((input) => input.kind === "choice");
  if (second !== undefined) {
    throw new RangeError(`hyway cannot give "${second.name}" to "${source}" through an engine yet`);
  }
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
