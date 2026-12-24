import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayGame } from "../HywayGame.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getGameScope } from "./getGameScope.js";
import { getGameTypeNames } from "./getGameTypeNames.js";
import { getKeptNames } from "./getKeptNames.js";

const STATE = "state";
const GAME_MODULE = "../src/index.ts";
const EVENTS_KIND = "!";
/** How every world ends: the game it holds, and the check that an earlier step left a value. */
const METHOD_LINES = [
  'return this.known(this.state, "game");',
  "}",
  "",
  "/** A value an earlier step put in the world; an error when none did. */",
  "known<Value>(value: Value | null, name: string): Value {",
  "if (value === null) throw new Error(`no ${name}: add a step that sets it`);",
  "return value;",
  "}",
  "}",
];

const toConstantName = (phrase: string): string => phrase.toUpperCase().replaceAll(" ", "_");

/**
 * A game's TypeScript world: the scenario state its steps share. It holds the options, the
 * game, the events the last transition provided and each name the steps keep with `let`.
 */
export function getTypeScriptWorldCode(game: HywayGame): string {
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, STATE);
  const getTypeName = (phrase: string): string => expressions.getTypeName(phrase);
  const world = `${toPascalCase(game.file.title)}World`;
  const defaults = `DEFAULT_${toConstantName(game.options.phrase)}`;
  const state = getTypeName(game.state.phrase);
  const events = game.file.items.find((item) => item.kind === EVENTS_KIND);
  const fields = [
    `options: ${getTypeName(game.options.phrase)} = ${defaults};`,
    `state: ${state} | null = null;`,
    ...(events === undefined
      ? []
      : [`events: ${getTypeName(typeNames.toList(events.phrase))} = [];`]),
    ...getKeptNames(game).map(
      ({ name, type }) => `${toCamelCase(name)}: ${getTypeName(type)} | null = null;`,
    ),
  ];
  const body = [
    `/** Scenario state for the ${game.file.title} steps: what one step leaves for the next. */`,
    `export class ${world} extends World {`,
    ...fields,
    "",
    "/** The game under test. */",
    `get game(): ${state} {`,
    ...METHOD_LINES,
  ].join("\n");
  const types = getGameTypeNames(game, body, getTypeName);
  const imports = [
    'import { setWorldConstructor, World } from "@cucumber/cucumber";',
    `import { ${defaults} } from "${GAME_MODULE}";`,
    `import type { ${types.join(", ")} } from "${GAME_MODULE}";`,
  ];
  return [imports.join("\n"), body, `setWorldConstructor(${world});`].join("\n\n").concat("\n");
}
