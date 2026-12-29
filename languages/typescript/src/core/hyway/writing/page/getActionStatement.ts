import type { HywayAction } from "../../HywayAction.js";
import { getActionCall } from "./getActionCall.js";
import { getReported } from "./getReported.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What does an action, as statements. Throws a RangeError for whatever `getActionCall` does. */
export const getActionStatement = (
  plan: HywayPagePlan,
  action: HywayAction,
  given: Readonly<Record<string, string>> = {},
): string => getReported(plan, action.phrase, getActionCall(plan, action, given));
