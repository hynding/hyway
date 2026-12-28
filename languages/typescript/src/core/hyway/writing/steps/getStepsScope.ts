import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import { typeNames } from "../typeNames.js";
import { getGameScope } from "./getGameScope.js";

const EVENTS_KIND = "!";
const EVENTS = "events";

/** The scope of the game's steps: the world holds the options, whether or not the state does, and the last events. */
export function getStepsScope(game: HywayGame): HywayScope {
  const scope = getGameScope(game);
  const events = game.file.items.find((item) => item.kind === EVENTS_KIND);
  scope.locals.set(game.options.phrase, game.options.phrase);
  if (events !== undefined) scope.locals.set(EVENTS, typeNames.toList(events.phrase));
  return scope;
}
