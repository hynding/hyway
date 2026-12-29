import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { getHostInputs } from "../engine/getHostInputs.js";
import { getFound } from "../getFound.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * The call of what the engine does under the name `action`. `given` are the types of what the
 * page has for it, by the names the written code calls them. Throws a RangeError when the engine
 * does no such thing, and when it takes anything else.
 */
export function getActionCall(
  { engine }: HywayPagePlan,
  action: string,
  given: Readonly<Record<string, string>>,
): string {
  const done = getFound(
    engine.does.find(({ name }) => name === action),
    `"${action}" among what the engine does`,
  );
  const taken = getHostInputs(done).map(({ type }) => type);
  if (taken.join() !== Object.values(given).join()) {
    const wanted = taken.length === 0 ? "nothing" : taken.join(", ");
    throw new RangeError(`hyway cannot do "${action}" there: it takes ${wanted}`);
  }
  return `engine.${toCamelCase(action)}(${Object.keys(given).join(", ")})`;
}
