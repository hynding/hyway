import type { HywayAction } from "../../HywayAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isKeptOver } from "./isKeptOver.js";

/** What a function beside the page takes to have the engine do something, and what it is handed. */
interface PageHands {
  readonly taken: string;
  readonly given: string;
}

/**
 * The parameters after the snapshot of a function whose code does `actions` to the game, each
 * after a comma; none where it does nothing.
 */
export const getPageHands = (plan: HywayPagePlan, actions: readonly HywayAction[]): PageHands => {
  if (actions.length === 0) return { taken: "", given: "" };
  if (plan.view !== null) return { taken: ", change: Change", given: ", change" };
  return plan.kept === null || actions.every(({ phrase }) => isKeptOver(plan, phrase))
    ? { taken: ", engine: Engine", given: ", engine" }
    : { taken: ", engine: Engine, report: Report", given: ", engine, report" };
};
