import type { HywayProblem } from "hyway/core";
import type { ScenarioResult } from "../scenarios/ScenarioResult.ts";
import { createListButton } from "./createListButton.ts";
import { getProblemPlace } from "./getProblemPlace.ts";
import type { Parts } from "./getParts.ts";

/** A scenario with its place in the hyway files. */
interface PlacedResult extends ScenarioResult {
  readonly problem: HywayProblem;
}

/** Lists the scenarios with whether each holds, the ones that do not first, each a way to its line. */
export function showScenarios(
  { scenariosList }: Parts,
  results: readonly PlacedResult[],
  goTo: (problem: HywayProblem) => void,
): void {
  const failed = results.filter(({ failure }) => failure !== null);
  const passed = results.filter(({ failure }) => failure === null);
  scenariosList.replaceChildren(
    ...[...failed, ...passed].map(({ name, failure, problem }) =>
      createListButton({
        text: failure === null ? `✓ ${name}` : `✗ ${problem.message}`,
        mark: getProblemPlace(problem),
        press: () => {
          goTo(problem);
        },
      }),
    ),
  );
}
