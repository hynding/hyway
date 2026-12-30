import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { getDealtLines } from "./getDealtLines.js";
import { getDoneLines } from "./getDoneLines.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether `code` calls the function or hands it on, and does not only say its name. */
const isDone = (code: string, name: string): boolean =>
  new RegExp(String.raw`(?<![.\w"])${name}[(),]`).test(code);

/**
 * The functions that start a game and have the engine do what the `code` of the page asks of it,
 * for a page with a state of its own; none for another.
 */
export function getViewActionBlocks(plan: HywayPagePlan, code: string): string[] {
  const { view, engine, file } = plan;
  if (view === null) return [];
  const done = engine.does.filter(
    ({ name }) =>
      file.items.every(({ phrase }) => phrase !== name) && isDone(code, toCamelCase(name)),
  );
  return [getDealtLines(plan, view), ...done.map((does) => getDoneLines(plan, view, does))].map(
    (lines) => lines.join("\n"),
  );
}
