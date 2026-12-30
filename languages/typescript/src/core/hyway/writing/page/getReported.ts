import { getEngineAction } from "./getEngineAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * The `call` that does `phrase` as statements: on a page that keeps something, one that reports
 * what happened, which takes the place of what was kept.
 */
export function getReported(plan: HywayPagePlan, phrase: string, call: string): string {
  if (plan.kept === null) return `${call};`;
  const isTold = plan.kept.eventType !== "" && getEngineAction(plan, phrase).isReporting;
  return isTold ? `report(${call});` : `${call}; report();`;
}
