import type { HywayPage } from "../../HywayPage.js";
import { getActionStatement } from "./getActionStatement.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Guarded = Pick<HywayPage["keys"][number], "action" | "guard">;

/**
 * What does an action, as statements, which a guard leaves undone while it does not hold: it reads
 * the `snapshot` in scope. Throws a RangeError for whatever `getActionCall` does.
 */
export function getGuardedStatement(
  plan: HywayPagePlan,
  { action, guard }: Guarded,
  given: Readonly<Record<string, string>> = {},
): string {
  const statement = getActionStatement(plan, action, given);
  if (guard === null) return statement;
  const condition = plan.expressions.getCondition(guard.condition, guard.word);
  return `if (${condition}) ${plan.kept === null ? statement : `{ ${statement} }`}`;
}
