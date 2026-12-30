import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayAction } from "../../HywayAction.js";
import { getActionValues } from "./getActionValues.js";
import { getReported } from "./getReported.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

const SNAPSHOT = "snapshot";

/** What puts in place of the page's state the one a function makes of it. */
const getChange = (name: string, values: readonly string[]): string =>
  values.length === 0
    ? `change(${name});`
    : `change((${SNAPSHOT}) => ${name}(${[SNAPSHOT, ...values].join(", ")}));`;

/** What does an action, as statements. Throws a RangeError for whatever `getActionValues` does. */
export function getActionStatement(
  plan: HywayPagePlan,
  action: HywayAction,
  given: Readonly<Record<string, string>> = {},
): string {
  const values = getActionValues(plan, action, given);
  const name = toCamelCase(action.phrase);
  if (plan.view !== null) return getChange(name, values);
  return getReported(plan, action.phrase, `engine.${name}(${values.join(", ")})`);
}
