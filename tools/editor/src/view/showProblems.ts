import type { HywayProblem } from "hyway/core";
import { createListButton } from "./createListButton.ts";
import type { Parts } from "./getParts.ts";

const getPlace = ({ path, line }: HywayProblem): string => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return line === null ? name : `${name}:${line}`;
};

/** Lists the problems of the game, each a way to its line. */
export function showProblems(
  { problems: box, problemsTitle, problemsList }: Parts,
  problems: readonly HywayProblem[],
  goTo: (problem: HywayProblem) => void,
): void {
  box.hidden = problems.length === 0;
  problemsTitle.textContent = problems.length === 1 ? "1 problem" : `${problems.length} problems`;
  problemsList.replaceChildren(
    ...problems.map((problem) =>
      createListButton({
        text: problem.message,
        mark: getPlace(problem),
        press: () => {
          goTo(problem);
        },
      }),
    ),
  );
}
