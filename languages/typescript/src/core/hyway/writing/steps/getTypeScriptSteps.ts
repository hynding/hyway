import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayStep } from "../../HywayStep.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import { getKeptNames } from "./getKeptNames.js";
import { getStepBody } from "./getStepBody.js";
import { getStepPlan } from "./getStepPlan.js";
import { getWorldName } from "./getWorldName.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayPlaceholder } from "./HywayPlaceholder.js";
import type { HywayWrittenStep } from "./HywayWrittenStep.js";
import { isTableLine } from "./isTableLine.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";
import { TypeScriptStepLines } from "./TypeScriptStepLines.js";

const PLACEHOLDER = /_([^_]+)_/g;
const EVENTS = "events";
const OPTIONS = "options";
/** A name no line starts with: the events are put in the world by a transition, not a `let`. */
const NEVER = "\n";

const isWhole = (type: string): boolean => typeNames.isNumber(type) && type !== typeNames.number;

/** The sentence as a cucumber expression: a whole number, a number or a text per placeholder. */
const getExpression = (sentence: string, placeholders: readonly HywayPlaceholder[]): string =>
  sentence.replace(PLACEHOLDER, (_, name: string) => {
    const type = placeholders.find((candidate) => candidate.name === name)?.type ?? "";
    if (isWhole(type)) return "{int}";
    return type === typeNames.number ? "{float}" : "{string}";
  });

const getParameter = ({ name, type, use }: HywayPlaceholder): string => {
  if (use === "read") return `${toCamelCase(name)}Text: string`;
  return `${toCamelCase(name)}: ${typeNames.isNumber(type) ? "number" : "string"}`;
};

/** The names of the world a step may read as variables: what the steps keep, the options and the events. */
const getWorldNames = (game: HywayGame): Parameters<typeof getStepBody>[1] => [
  { name: OPTIONS, start: NEVER, line: `const ${OPTIONS} = this.${OPTIONS};` },
  ...getKeptNames(game).map(({ name }) => {
    const local = toCamelCase(name);
    return {
      name: local,
      start: `this.${local} = `,
      line: `const ${local} = this.known(this.${local}, "${name}");`,
    };
  }),
  { name: EVENTS, start: NEVER, line: `const ${EVENTS} = this.${EVENTS};` },
];

const getStep = (game: HywayGame, step: HywayStep): HywayWrittenStep => {
  const plan = getStepPlan(game, step);
  const world = getWorldName(game);
  const parameters = [
    `this: ${world}`,
    ...plan.placeholders.map(getParameter),
    ...(step.lines.some(isTableLine) ? ["table: DataTable"] : []),
  ];
  const reads = plan.placeholders
    .filter(({ use }) => use === "read")
    .map(({ name, type }) => {
      const local = toCamelCase(name);
      const read = typeScriptParsingNames.getRead(getWrittenForm(game, type), `${local}Text`);
      return `const ${local} = ${read};`;
    });
  const lines = new TypeScriptStepLines(game, plan).getLines(step.lines);
  return {
    header: [
      `${step.word}("${getExpression(step.sentence, plan.placeholders)}", function (${parameters.join(", ")}) {`,
    ],
    body: [...reads, ...getStepBody(lines, getWorldNames(game))],
  };
};

/** Every step of the game's `## Steps` as TypeScript, in the order the game file has them. */
export function getTypeScriptSteps(game: HywayGame): HywayWrittenStep[] {
  return game.file.steps.map((step) => getStep(game, step));
}
