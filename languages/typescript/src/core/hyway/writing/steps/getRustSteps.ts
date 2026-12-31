import type { HywayStep } from "../../HywayStep.js";
import type { HywayGame } from "../HywayGame.js";
import { RustOwnership } from "../RustOwnership.js";
import { getGameScope } from "./getGameScope.js";
import { getCucumberExpression } from "./getCucumberExpression.js";
import { getKeptNames } from "./getKeptNames.js";
import { getRustKeptType } from "./getRustKeptType.js";
import { getStepBody } from "./getStepBody.js";
import { getStepPlan } from "./getStepPlan.js";
import { getWorldName } from "./getWorldName.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayWrittenStep } from "./HywayWrittenStep.js";
import { isMentioned } from "./isMentioned.js";
import { isTableLine } from "./isTableLine.js";
import { rustParsingNames } from "./rustParsingNames.js";
import { RustStepLines } from "./RustStepLines.js";

type WorldNames = Parameters<typeof getStepBody>[1];

const NOT_A_WORD = /[^a-z0-9]+/g;
const EDGE_UNDERSCORES = /^_+|_+$/g;
const EVENTS = "events";
const OPTIONS = "options";
const GAME = "game";
/** A name no line starts with: nothing but a `let` puts a value of its own in the world. */
const NEVER = "\n";
/** How the line starts that puts a new game in the world, which the lines after it borrow. */
const NEW_GAME = "world.state = ";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");
/** The step's function is named after its sentence, placeholders and all. */
const getFunctionName = (sentence: string): string =>
  sentence.toLowerCase().replace(NOT_A_WORD, "_").replace(EDGE_UNDERSCORES, "");

/** The options as a variable: a copy, or a borrow of options that hold what cannot be copied. */
const getOptionsName = (game: HywayGame): WorldNames[number] => {
  const isCopied = new RustOwnership(getGameScope(game)).isCopied(game.options.phrase);
  const line = `let ${OPTIONS} = ${isCopied ? "" : "&"}world.${OPTIONS};`;
  return { name: OPTIONS, start: NEVER, line };
};

/** The names of the world a step may read as variables: what the steps keep, the options and the events. */
const getWorldNames = (game: HywayGame): WorldNames => [
  getOptionsName(game),
  ...getKeptNames(game).map((kept) => {
    const local = toSnakeCase(kept.name);
    const borrow = getRustKeptType(game, kept, (phrase) => phrase).isChanged ? "as_mut" : "as_ref";
    return {
      name: local,
      start: `world.${local} = `,
      line: `let ${local} = world.${local}.${borrow}().expect("no ${kept.name}: add a step that sets it");`,
    };
  }),
  { name: EVENTS, start: NEVER, line: `let ${EVENTS} = &world.${EVENTS};` },
];

const getStep = (game: HywayGame, step: HywayStep): HywayWrittenStep => {
  const plan = getStepPlan(game, step);
  const writer = new RustStepLines(game, plan);
  const taken = [
    ...plan.placeholders.map((placeholder) => {
      const name = toSnakeCase(placeholder.name);
      return `${name}${placeholder.use === "read" ? "_text" : ""}: ${writer.getParameterType(placeholder)}`;
    }),
    ...(step.lines.some(isTableLine) ? ["step: &Step"] : []),
  ];
  const reads = plan.placeholders
    .filter(({ use }) => use === "read")
    .map(({ name, type }) => {
      const local = toSnakeCase(name);
      return `let ${local} = ${rustParsingNames.getRead(getWrittenForm(game, type), `${local}_text`)};`;
    });
  const lines = writer.getLines(step.lines);
  const borrow = writer.isChanging ? "as_mut" : "as_ref";
  const borrowed = {
    name: GAME,
    start: NEW_GAME,
    line: `let ${GAME} = world.state.${borrow}().expect("no game: add a step that creates a new game");`,
  };
  const expression = getCucumberExpression(step.sentence, plan.placeholders);
  const word = step.word.toLowerCase();
  const body = [...reads, ...getStepBody(lines, [...getWorldNames(game), borrowed])];
  // A step that only makes something and looks at it takes the world, as every step does, unnamed.
  const world = isMentioned(body.join("\n"), "world") ? "world" : "_";
  const parameters = [`${world}: &mut ${getWorldName(game)}`, ...taken];
  return {
    header: [
      plan.placeholders.length === 0
        ? `#[${word}("${expression}")]`
        : `#[${word}(expr = "${expression}")]`,
      `fn ${getFunctionName(step.sentence)}(${parameters.join(", ")}) {`,
    ],
    body,
  };
};

/** Every step of the game's `## Steps` as Rust, in the order the game file has them. */
export function getRustSteps(game: HywayGame): HywayWrittenStep[] {
  return game.file.steps.map((step) => getStep(game, step));
}
