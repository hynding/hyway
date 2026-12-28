import type { HywayEngine } from "../../HywayEngine.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { itemKinds } from "../itemKinds.js";
import { getDone } from "./getDone.js";
import { getShown } from "./getShown.js";
import type { HywayDone } from "./HywayDone.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";

const EVENTS = "!";
const FUNCTION = "%";

/** The game's first creation that takes nothing but its options and its random, or undefined. */
const findStart = (game: HywayGame, randomType: string): HywayDone | undefined => {
  const item = [...game.items.values()].find(
    ({ kind, isPrivate, inputs }) =>
      itemKinds.isCreation(kind) &&
      !isPrivate &&
      inputs.every(({ name, type }) => name === game.options.phrase || type === randomType),
  );
  if (item === undefined) return undefined;
  return getDone(game, { name: item.phrase, source: item.phrase }, randomType);
};

/**
 * The game's engine, worked out from its `## Engine`. A game whose engine does nothing that
 * starts one begins with the creation the options and the random suffice for, as a game does
 * whose restart keeps something. Throws a RangeError when the game has none, no such creation, when it reports events the game does not
 * have, and for whatever `getShown` and `getDone` throw one for.
 */
export function getEnginePlan(game: HywayGame): HywayEnginePlan {
  const engine = getFound(game.file.engine, "the game's engine");
  const seeded =
    engine.random === ""
      ? null
      : getFound(game.items.get(engine.random), `an item called "${engine.random}"`);
  const randomType = seeded?.provides ?? "";
  const isAsked = (done: HywayEngine["does"][number]): boolean =>
    game.items.get(done.source)?.kind === FUNCTION;
  const does = engine.does
    .filter((done) => !isAsked(done))
    .map((done) => getDone(game, done, randomType));
  return {
    shows: engine.shows.map((shown) => getShown(game, shown)),
    does,
    asked: engine.does.filter(isAsked).map((done) => getShown(game, done)),
    start: getFound(
      does.find((done) => done.isStarting) ?? findStart(game, randomType),
      "what starts a new game",
    ),
    options: engine.options.map((name) =>
      getFound(
        game.options.fields.find((field) => field.name === name),
        `the option "${name}"`,
      ),
    ),
    seeded,
    randomType,
    reported: engine.isReporting
      ? getFound(
          game.file.items.find((item) => item.kind === EVENTS),
          "the events the engine reports",
        )
      : null,
  };
}
