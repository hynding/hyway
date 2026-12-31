import type { HywayFile } from "../../HywayFile.js";
import type { HywayGame } from "../HywayGame.js";
import { getCucumberExpression } from "./getCucumberExpression.js";
import { getExpressionPattern } from "./getExpressionPattern.js";
import { getScenarioSteps } from "./getScenarioSteps.js";
import { getStepPlan } from "./getStepPlan.js";

/** A line of a scenario that no step gives a meaning, and what says so. */
interface UnknownStep {
  readonly line: string;
  readonly message: string;
}

/**
 * The steps of the scenarios of `topics` that none under the game's `## Steps` gives a meaning. A
 * step is found by its word too, since Rust's cucumber goes by it. A step of an outline is asked
 * about with each row of its examples, and the message says the first that has none. None for a
 * game with no `## Steps`, whose tests are not written from its hyway files. Throws a RangeError
 * for whatever `getStepPlan` throws one for.
 */
export function getUnknownSteps(game: HywayGame, topics: readonly HywayFile[]): UnknownStep[] {
  if (game.file.steps.length === 0) return [];
  const known = game.file.steps.map((step) => {
    const { placeholders } = getStepPlan(game, step);
    const pattern = getExpressionPattern(getCucumberExpression(step.sentence, placeholders));
    return { word: step.word, pattern };
  });
  const steps = topics.flatMap(({ scenarios }) => scenarios.flatMap(getScenarioSteps));
  return steps.flatMap(({ line, word, sentences }) => {
    const unknown = sentences.find(
      (sentence) => !known.some((step) => step.word === word && step.pattern.test(sentence)),
    );
    if (unknown === undefined) return [];
    return [{ line, message: `hyway cannot find the step "${word} ${unknown}"` }];
  });
}
