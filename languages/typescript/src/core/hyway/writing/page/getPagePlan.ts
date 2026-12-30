import { getEnginePlan } from "../engine/getEnginePlan.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { getPageKept } from "./getPageKept.js";
import { getPageScope } from "./getPageScope.js";
import { getPageView } from "./getPageView.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { refuseSharedIds } from "./refuseSharedIds.js";

const SNAPSHOT = "snapshot";

/**
 * The game's page, or null when none of its files has a `## Page`. Throws a RangeError for
 * whatever `getEnginePlan` and `getPageView` throw one for, and for two parts of the page with one
 * id.
 */
export function getPagePlan(game: HywayGame): HywayPagePlan | null {
  const file = game.topics.find((topic) => topic.page !== null);
  if (file === undefined) return null;
  const engine = getEnginePlan(game);
  const page = getFound(file.page, "the game's page");
  refuseSharedIds(page);
  const view = getPageView(page, file, engine);
  const kept = view === null ? getPageKept(page, file, engine) : null;
  const scope = getPageScope(game, file, { engine, kept, view });
  return {
    game,
    file,
    page,
    engine,
    kept,
    view,
    scope,
    expressions: new TypeScriptExpressions(scope, SNAPSHOT, SNAPSHOT),
  };
}
