import type { HywayProblem } from "hyway/core";
import type { Findings } from "../toolchain/Findings.ts";
import { createListButton } from "./createListButton.ts";
import type { Parts } from "./getParts.ts";
import { getProblemPlace } from "./getProblemPlace.ts";

const getCount = (count: number, noun: string): string =>
  count === 1 ? `1 ${noun}` : `${count} ${noun}s`;

const getTitle = ({ problems, warnings }: Findings): string =>
  [
    ...(problems.length > 0 ? [getCount(problems.length, "problem")] : []),
    ...(warnings.length > 0 ? [getCount(warnings.length, "warning")] : []),
  ].join(", ");

/** Lists the problems of the game and then its warnings, each a way to its line. */
export function showProblems(
  { problems: box, problemsTitle, problemsList }: Parts,
  findings: Findings,
  goTo: (problem: HywayProblem) => void,
): void {
  const { problems, warnings } = findings;
  const createItem = (problem: HywayProblem, text: string): HTMLElement =>
    createListButton({
      text,
      mark: getProblemPlace(problem),
      press: () => {
        goTo(problem);
      },
    });
  box.hidden = problems.length + warnings.length === 0;
  problemsTitle.textContent = getTitle(findings);
  problemsList.replaceChildren(
    ...problems.map((problem) => createItem(problem, problem.message)),
    ...warnings.map((warning) => createItem(warning, `Warning: ${warning.message}`)),
  );
}
