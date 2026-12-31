import { getEngineAction } from "./getEngineAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isKeptOver } from "./isKeptOver.js";

/**
 * The `call` that does `phrase` as statements: on a page that keeps something, one that reports
 * what happened, which takes the place of what was kept.
 */
export function getReported(plan: HywayPagePlan, phrase: string, call: string): string {
  if (plan.kept === null || isKeptOver(plan, phrase)) return `${call};`;
  if (plan.kept.eventType === "") return `${call}; report();`;
  return getEngineAction(plan, phrase).isReporting ? `report(${call});` : `${call}; report();`;
}
