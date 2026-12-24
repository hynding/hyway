import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { getGameScope } from "../steps/getGameScope.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { getEnginePlan } from "./getEnginePlan.js";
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

const getItemName = ({ game, expressions }: Writing, phrase: string): string =>
  expressions.getItemName(getFound(game.items.get(phrase), `an item called "${phrase}"`));

/** One value of the snapshot; a list is copied, since the state's own is not to be changed. */
const getShownLine = (writing: Writing, shown: HywayShown): string => {
  const name = toCamelCase(shown.source);
  const paths = {
    state: `${STATE}.${name}`,
    options: `${STATE}.${OPTIONS}.${name}`,
    item: shown.owner === "item" ? `${getItemName(writing, shown.source)}(${STATE})` : "",
  };
  const value = shown.kind === "shapes" ? `[...${paths[shown.owner]}]` : paths[shown.owner];
  return `${toCamelCase(shown.name)}: ${value},`;
};

/** The call of a transition: the state first unless it starts one, then what it takes. */
const getCall = (writing: Writing, done: HywayDone): string => {
  const values = done.inputs.map((input) =>
    input.kind === "choice" ? toCamelCase(input.name) : input.kind,
  );
  const inputs = done.isStarting ? values : [STATE, ...values];
  return `${writing.expressions.getItemName(done.item)}(${inputs.join(", ")})`;
};

/** The state a call gives, which stands beside the events when there are any. */
const getState = (call: string, done: HywayDone): string =>
  done.isEventful ? `${call}.state` : call;

/** One method of the engine. A yes or no is whether the transition gave another state. */
const getDoneLines = (writing: Writing, done: HywayDone): string[] => {
  const taken = done.inputs.filter((input) => input.kind === "choice").map(({ name }) => name);
  const start = `${toCamelCase(done.name)}(${taken.map(toCamelCase).join(", ")}) {`;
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

const getImportLines = (writing: Writing, types: readonly string[]): string[] => {
  const called = [
    ...writing.plan.does.map((done) => writing.expressions.getItemName(done.item)),
    ...writing.plan.shows
      .filter((shown) => shown.owner === "item")
      .map((shown) => getItemName(writing, shown.source)),
  ];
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
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, `${STATE}.${OPTIONS}`);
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
    ...plan.shows.map((shown) => getShownLine(writing, shown)),
    "}),",
    ...plan.does.flatMap((done) => getDoneLines(writing, done)),
    "};",
    "}",
  ];
  const imports = getImportLines(writing, [state, options, ...random]);
  return [imports.join("\n"), body.join("\n")].join("\n\n").concat("\n");
}
