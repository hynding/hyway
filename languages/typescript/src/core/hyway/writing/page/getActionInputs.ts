import { getHostInputs } from "../engine/getHostInputs.js";
import { itemKinds } from "../itemKinds.js";
import { getEngineAction } from "./getEngineAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * What an action takes: that of the page's own transition `phrase`, or of what the engine does
 * under that name. Throws a RangeError when neither is there.
 */
export function getActionInputs(
  plan: HywayPagePlan,
  phrase: string,
): readonly { readonly name: string; readonly type: string }[] {
  const own = plan.view === null ? undefined : plan.scope.items.get(phrase);
  return own !== undefined && itemKinds.isStateful(own.kind)
    ? own.inputs
    : getHostInputs(getEngineAction(plan, phrase));
}
