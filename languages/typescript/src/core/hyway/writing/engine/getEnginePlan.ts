import type { HywayEngine } from "../../HywayEngine.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { getDone } from "./getDone.js";
import { getShown } from "./getShown.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";

const EVENTS = "!";
const FUNCTION = "%";

/**
 * The game's engine, worked out from its `## Engine`. Throws a RangeError when the game has
 * none, when nothing it does starts a new game, when it reports events the game does not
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
      does.find((done) => done.isStarting),
      "what starts a new game among what the engine does",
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
