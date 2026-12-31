import type { HywayStep } from "../../HywayStep.js";
import { getExampleCells } from "./getExampleCells.js";

/**
 * A step as a scenario has it: its line, the word it starts with (that of the step before it for
 * `And`, `But` and `*`), and what follows that word, once for each row of the scenario's examples.
 */
interface ScenarioStep {
  readonly line: string;
  readonly word: HywayStep["word"];
  readonly sentences: readonly string[];
}

/** A scenario as far as it is read: its steps with their blanks, and each table of its examples. */
interface Scenario {
  readonly steps: Omit<ScenarioStep, "sentences">[];
  readonly examples: string[][][];
  isInExamples: boolean;
}

const TEXT_MARK = /^(?:"""|```)/;
const SCENARIO = /^(?:Scenario|Example|Background|Rule)\b[^:]*:/;
const EXAMPLES = /^(?:Examples|Scenarios):/;
const STEP = /^(Given|When|Then|And|But|\*) +/;
const BLANK = /<([^<>]+)>/g;
const ROW_START = "|";

const getStarted = (): Scenario => ({ steps: [], examples: [], isInExamples: false });

/** The word a step is found by. */
const getWord = (said: string, before: HywayStep["word"] | undefined): HywayStep["word"] =>
  said === "Given" || said === "When" || said === "Then" ? said : (before ?? "Given");

const readLine = (scenario: Scenario, line: string): void => {
  const { steps, examples } = scenario;
  if (EXAMPLES.test(line)) {
    scenario.isInExamples = true;
    examples.push([]);
  } else if (line.startsWith(ROW_START)) {
    if (scenario.isInExamples) examples.at(-1)?.push(getExampleCells(line));
  } else {
    const [, said] = STEP.exec(line) ?? [];
    if (said !== undefined) steps.push({ line, word: getWord(said, steps.at(-1)?.word) });
  }
};

/** The lines of each scenario, trimmed, without the texts between marks. */
const getScenarios = (text: string): Scenario[] => {
  let scenario = getStarted();
  const scenarios = [scenario];
  let isInText = false;
  for (const line of text.split("\n").map((each) => each.trim())) {
    if (TEXT_MARK.test(line)) {
      isInText = !isInText;
    } else if (!isInText && SCENARIO.test(line)) {
      scenario = getStarted();
      scenarios.push(scenario);
    } else if (!isInText) {
      readLine(scenario, line);
    }
  }
  return scenarios;
};

/** The values of each row of the examples by their names; one with none for a scenario without. */
const getRows = ({ examples }: Scenario): ReadonlyMap<string, string>[] => {
  if (examples.length === 0) return [new Map()];
  return examples.flatMap(([names = [], ...rows]) =>
    rows.map((cells) => new Map(names.map((name, index) => [name, cells[index] ?? ""]))),
  );
};

const getFilled = (sentence: string, row: ReadonlyMap<string, string>): string =>
  sentence.replace(BLANK, (blank, name: string) => row.get(name) ?? blank);

/** The steps of a block of scenarios, in order. */
export function getScenarioSteps(text: string): ScenarioStep[] {
  return getScenarios(text).flatMap((scenario) => {
    const rows = getRows(scenario);
    return scenario.steps.map(({ line, word }) => {
      const sentence = line.replace(STEP, "");
      return { line, word, sentences: rows.map((row) => getFilled(sentence, row)) };
    });
  });
}
