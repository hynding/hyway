import type { HywayEnginePlan } from "../engine/HywayEnginePlan.js";
import type { HywayShown } from "../engine/HywayShown.js";
import { getFound } from "../getFound.js";

/** What the engine works out under the name `question`. Throws a RangeError when it does not. */
export const getAsked = ({ asked }: HywayEnginePlan, question: string): HywayShown =>
  getFound(
    asked.find(({ name }) => name === question),
    `"${question}" among what the engine works out`,
  );
