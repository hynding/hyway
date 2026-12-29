import type { HywayDone } from "../engine/HywayDone.js";
import { getFound } from "../getFound.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What the engine does under the name `phrase`. Throws a RangeError when it does no such thing. */
export const getEngineAction = ({ engine }: HywayPagePlan, phrase: string): HywayDone =>
  getFound(
    engine.does.find(({ name }) => name === phrase),
    `"${phrase}" among what the engine does`,
  );
