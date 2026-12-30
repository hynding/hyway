import { AstBuilder, compile, GherkinClassicTokenMatcher, Parser } from "@cucumber/gherkin";
import {
  type GherkinDocument,
  IdGenerator,
  type Pickle,
  type PickleStep,
} from "@cucumber/messages";
import type { HywayWrittenFile } from "hyway/core";
import type { ScenarioResult } from "../scenarios/ScenarioResult.ts";
import { stepBook } from "./stepBook.ts";
import type { World } from "./World.ts";

/** The scenarios a game's TypeScript answers to. */
const TAG = "@typescript";

const newId = IdGenerator.incrementing();

/** The table under a step, as cucumber hands it to the step's action. */
const getTable = (step: PickleStep): { raw: () => string[][] }[] => {
  const rows = step.argument?.dataTable?.rows;
  if (rows === undefined) return [];
  return [{ raw: () => rows.map(({ cells }) => cells.map(({ value }) => value)) }];
};

const runStep = async (world: World, step: PickleStep): Promise<void> => {
  const matches = stepBook.definitions.flatMap(({ expression, action }) => {
    const values = expression.match(step.text);
    return values === null ? [] : [{ action, values }];
  });
  const [match, another] = matches;
  if (match === undefined) throw new Error("no step in ## Steps means this");
  if (another !== undefined) throw new Error("more than one step in ## Steps means this");
  const values = match.values.map((value) => value.getValue<unknown>(world));
  await Reflect.apply(match.action, world, [...values, ...getTable(step)]);
};

/** The steps of a feature by their id, worded as they stand there. */
const getStepWords = ({ feature }: GherkinDocument): ReadonlyMap<string, string> => {
  const children = feature?.children.flatMap((child) => [child, ...(child.rule?.children ?? [])]);
  const steps = children?.flatMap(({ background, scenario }) => [
    ...(background?.steps ?? []),
    ...(scenario?.steps ?? []),
  ]);
  return new Map(steps?.map(({ id, keyword, text }) => [id, `${keyword}${text}`]));
};

const runScenario = async (
  { steps }: Pickle,
  words: ReadonlyMap<string, string>,
): Promise<ScenarioResult["failure"]> => {
  const world = stepBook.createWorld();
  for (const step of steps) {
    try {
      await runStep(world, step);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { step: words.get(step.astNodeIds[0] ?? "") ?? step.text, message };
    }
  }
  return null;
};

const runFeature = async ({ path, text }: HywayWrittenFile): Promise<ScenarioResult[]> => {
  const document = new Parser(new AstBuilder(newId), new GherkinClassicTokenMatcher()).parse(text);
  const words = getStepWords(document);
  const results: ScenarioResult[] = [];
  for (const pickle of compile(document, path, newId)) {
    if (!pickle.tags.some(({ name }) => name === TAG)) continue;
    results.push({ path, name: pickle.name, failure: await runScenario(pickle, words) });
  }
  return results;
};

/** Runs every scenario of the features, one after another, with the steps in the step book. */
export async function runFeatures(
  features: readonly HywayWrittenFile[],
): Promise<ScenarioResult[]> {
  const results: ScenarioResult[] = [];
  for (const feature of features) results.push(...(await runFeature(feature)));
  return results;
}
