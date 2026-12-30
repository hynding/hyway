import type { HywayFile } from "../../HywayFile.js";
import type { HywayPage } from "../../HywayPage.js";
import type { HywayEnginePlan } from "../engine/HywayEnginePlan.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import type { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import type { HywayPageKept } from "./HywayPageKept.js";
import type { HywayPageView } from "./HywayPageView.js";

/**
 * A game's page, worked out from its page `file`: what its `## Page` says, the engine under it,
 * what the page keeps beside it, null when it keeps nothing, the state it has of its own, null when
 * it has none, and the scope its `## Board` and its own items are written in, where the only names
 * are theirs, what the engine shows, what the page has beside it and the game's functions that read
 * no state.
 */
export interface HywayPagePlan {
  readonly game: HywayGame;
  readonly file: HywayFile;
  readonly page: HywayPage;
  readonly engine: HywayEnginePlan;
  readonly kept: HywayPageKept | null;
  readonly view: HywayPageView | null;
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
}
