import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayDone } from "../engine/HywayDone.js";
import { getHostInputs } from "../engine/getHostInputs.js";
import { getTypeScriptDocLines } from "../getTypeScriptDocLines.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { HywayPageView } from "./HywayPageView.js";

/** What the function does: starts another game, or does something to the one that is not playing. */
const getBody = (view: HywayPageView, done: HywayDone, call: string): string[] => {
  if (done.isStarting) {
    const options = view.options.length === 0 ? "" : ", state";
    return [`${call};`, `return ${toCamelCase(view.start.phrase)}(state.engine${options});`];
  }
  const next = "...state, ...state.engine.snapshot()";
  return [
    "if (state.isPlaying) return state;",
    ...(done.isReporting
      ? [`const events = ${call};`, `return { ${next}, ...getPlaying(events) };`]
      : [`${call};`, `return { ${next} };`]),
  ];
};

/**
 * What the engine does as a function of a page with a state of its own, which gives the next
 * state. It does nothing while something plays out, unless it starts another game.
 */
export function getDoneLines(
  { expressions }: HywayPagePlan,
  view: HywayPageView,
  done: HywayDone,
): string[] {
  const inputs = getHostInputs(done);
  const taken = inputs.map(
    ({ name, type }) => `, ${toCamelCase(name)}: ${expressions.getTypeName(type)}`,
  );
  const name = toCamelCase(done.name);
  const call = `state.engine.${name}(${inputs.map((input) => toCamelCase(input.name)).join(", ")})`;
  return [
    ...getTypeScriptDocLines(done.isStarting ? [] : done.item.description, ""),
    `function ${name}(state: View${taken.join("")}): View {`,
    ...getBody(view, done, call),
    "}",
  ];
}
