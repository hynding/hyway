import type { HywayStep } from "../../HywayStep.js";
import type { HywayScope } from "../HywayScope.js";
import type { HywayPlaceholder } from "./HywayPlaceholder.js";

/**
 * What a writer needs to write one step: the step, its placeholders in the order of its
 * sentence, and the scope its lines are written in, where the placeholders, the last
 * transition's `events` and the names the steps keep are names a sentence introduced.
 */
export interface HywayStepPlan {
  readonly step: HywayStep;
  readonly placeholders: readonly HywayPlaceholder[];
  readonly scope: HywayScope;
}
