import type { HywayPage } from "../../HywayPage.js";
import type { HywaySentence } from "../../HywaySentence.js";
import type { HywayEnginePlan } from "../engine/HywayEnginePlan.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import type { TypeScriptExpressions } from "../TypeScriptExpressions.js";

/**
 * A game's page, worked out from its page file: what its `## Page` says, the sentences of its
 * `## Board`, the engine under it, and the scope both are written in, where the only names are
 * what the engine shows.
 */
export interface HywayPagePlan {
  readonly game: HywayGame;
  readonly page: HywayPage;
  readonly board: readonly HywaySentence[];
  readonly engine: HywayEnginePlan;
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
}
