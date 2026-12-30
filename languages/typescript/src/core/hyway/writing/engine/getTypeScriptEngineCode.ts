import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayGame } from "../HywayGame.js";
import { isWrittenItem } from "../isWrittenItem.js";
import { getGameScope } from "../steps/getGameScope.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getEnginePlan } from "./getEnginePlan.js";
import { getHostInputs } from "./getHostInputs.js";
import type { HywayDone } from "./HywayDone.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";
import type { HywayShown } from "./HywayShown.js";

const STATE = "state";
const OPTIONS = "options";
const RANDOM = "random";
const GAME_MODULE = "../typescript/src/index.ts";
const ENGINE_MODULE = "./engine.ts";

/** What the game's own values are called and how they are written, for every part below. */
interface Writing {
  readonly game: HywayGame;
  readonly plan: HywayEnginePlan;
  readonly expressions: TypeScriptExpressions;
}

/** A value as it is read from the state. A snapshot only lends a list, and no state changes one it holds. */
const getShownValue = ({ expressions }: Writing, { source, type }: HywayShown): string =>
  expressions.getValue(source, type);

/** What the engine works out when asked, whose list is the host's to change. */
const getAskedValue = (writing: Writing, shown: HywayShown): string => {
  const { type, kind } = shown;
  const value = getShownValue(writing, shown);
  const isListed = kind === "flat" && typeNames.isList(type);
  return isListed && !typeNames.isOptional(type) ? `[...${value}]` : value;
};

/** The call of a transition: the state first unless it starts one, then what it takes. */
const getCall = (writing: Writing, done: HywayDone): string => {
  const given = getHostInputs(done);
  const values = done.inputs.map((input) =>
    given.includes(input) ? toCamelCase(input.name) : input.kind,
  );
  const inputs = done.isStarting ? values : [STATE, ...values];
  return `${writing.expressions.getItemName(done.item)}(${inputs.join(", ")})`;
};

/** The state a call gives, which stands beside the events when there are any. */
const getState = (call: string, done: HywayDone): string =>
  done.isEventful ? `${call}.state` : call;

/** One method of the engine. A yes or no is whether the transition gave another state. */
const getDoneLines = (writing: Writing, done: HywayDone): string[] => {
  const taken = getHostInputs(done).map(({ name }) => toCamelCase(name));
  const start = `${toCamelCase(done.name)}(${taken.join(", ")}) {`;
  const call = getCall(writing, done);
  if (done.isReporting) {
    return [
      start,
      `const result = ${call};`,
      `${STATE} = result.state;`,
      "return result.events;",
      "},",
    ];
  }
  if (!done.isAnswering) return [start, `${STATE} = ${getState(call, done)};`, "},"];
  return [
    start,
    `const next = ${call};`,
    `const isAccepted = next !== ${STATE};`,
    `${STATE} = next;`,
    "return isAccepted;",
    "},",
  ];
};

/** The items of the game the engine calls, and the types it names, brought in from the game. */
const getImportLines = (writing: Writing, types: readonly string[], code: string): string[] => {
  const { game, expressions } = writing;
  const called = [...game.items.values()]
    .filter(isWrittenItem)
    .map((item) => expressions.getItemName(item))
    .filter((name) => code.includes(`${name}(${STATE}`) || code.includes(` = ${name}(`));
  return [
    `import { ${[...new Set(called)].sort().join(", ")} } from "${GAME_MODULE}";`,
    `import type { ${[...types].sort().join(", ")} } from "${GAME_MODULE}";`,
    `import type { Engine, Snapshot } from "${ENGINE_MODULE}";`,
  ];
};

/**
 * The engine a renderer drives, over a game's TypeScript: it starts from the options it is
 * given, draws from the random it is given, and keeps the latest state.
 */
export function getTypeScriptEngineCode(game: HywayGame): string {
  const isKept = game.state.fields.some((field) => field.name === game.options.phrase);
  // A state that does not keep the options is read beside the ones the engine was given.
  const optionsPath = isKept ? `${STATE}.${OPTIONS}` : OPTIONS;
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, optionsPath);
  const writing: Writing = { game, plan: getEnginePlan(game), expressions };
  const { plan } = writing;
  const state = expressions.getTypeName(game.state.phrase);
  const options = expressions.getTypeName(game.options.phrase);
  const random = plan.randomType === "" ? [] : [expressions.getTypeName(plan.randomType)];
  const inputs = [`${OPTIONS}: ${options}`, ...random.map((type) => `${RANDOM}: ${type}`)];
  const drawing = random.length === 0 ? "" : ` and draws from \`${RANDOM}\``;
  const body = [
    `/** The TypeScript game as an engine: it starts from \`${OPTIONS}\`${drawing}. */`,
    `export function createTypeScriptEngine(${inputs.join(", ")}): Engine {`,
    `let ${STATE}: ${state} = ${getState(getCall(writing, plan.start), plan.start)};`,
    "return {",
    "snapshot: (): Snapshot => ({",
    ...plan.shows.map((shown) => `${toCamelCase(shown.name)}: ${getShownValue(writing, shown)},`),
    "}),",
    ...plan.does.flatMap((done) => getDoneLines(writing, done)),
    ...plan.asked.map(
      (shown) => `${toCamelCase(shown.name)}: () => ${getAskedValue(writing, shown)},`,
    ),
    "};",
    "}",
  ].join("\n");
  const imports = getImportLines(writing, [state, options, ...random], body);
  return [imports.join("\n"), body].join("\n\n").concat("\n");
}
