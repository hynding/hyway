import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayLanguage } from "../../HywayLanguage.js";
import { getGameClassName } from "../engine/getGameClassName.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { PAGE_BOARDS } from "./PAGE_BOARDS.js";

/** A board to start a page on, and the name of the game's Rust module (`game_snake`). */
interface PageStart {
  readonly board: (typeof PAGE_BOARDS)[number];
  readonly module: string;
}

const DEFAULTS = "DEFAULT_OPTIONS";
const OPTIONS = "options";
const DEFAULTS_IMPORT = `import { ${DEFAULTS} } from "../../typescript/src/index.ts";`;

/**
 * What a file imports beside the library, the statements before its engine, and the engine of a
 * game with what the written code calls `given`.
 */
interface EngineStart {
  readonly imports: readonly string[];
  readonly lines: readonly string[];
  readonly engine: string;
}

const getTypeScriptStart = ({ engine }: HywayPagePlan, given: string): EngineStart => {
  const random = engine.randomType === "" ? "" : ", Math.random";
  return {
    imports: ['import { createTypeScriptEngine } from "../engine-typescript.ts";'],
    lines: [],
    engine: `createTypeScriptEngine(${given}${random})`,
  };
};

const getRustStart = (
  { game, engine }: HywayPagePlan,
  given: string,
  module: string,
): EngineStart => {
  const name = getGameClassName(game.file.title);
  const values = [
    ...(engine.seeded === null ? [] : ["Date.now() >>> 0"]),
    ...engine.options.map((option) => `${given}.${toCamelCase(option.name)}`),
  ];
  return {
    imports: [
      `import init, { ${name} } from "../wasm/${module}.js";`,
      'import { createRustEngine } from "../engine-rust.ts";',
    ],
    lines: ["await init();"],
    engine: `createRustEngine(new ${name}(${values.join(", ")}))`,
  };
};

/**
 * The file a page loads to play the game of one language on one board: with the options it has by
 * default, or, for a page with settings, with those the page asks each game for.
 */
export function getPageStartCode(
  plan: HywayPagePlan,
  language: HywayLanguage,
  { board, module }: PageStart,
): string {
  const isSet = plan.page.settings.length > 0;
  const given = isSet ? OPTIONS : DEFAULTS;
  const start =
    language === "rust" ? getRustStart(plan, given, module) : getTypeScriptStart(plan, given);
  const engine = isSet
    ? `(${start.engine.includes(OPTIONS) ? OPTIONS : ""}) => ${start.engine}`
    : start.engine;
  return [
    `import { ${board.create} } from "hyway/web/boards/${board.create}";`,
    'import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";',
    'import { startGamePage } from "hyway/web/pages/startGamePage";',
    ...(start.engine.includes(DEFAULTS) ? [DEFAULTS_IMPORT] : []),
    ...start.imports,
    'import { getPage } from "../page.ts";',
    "",
    ...start.lines,
    ...(isSet ? [] : [`const engine = ${engine};`]),
    `const board = ${board.create}(getRequiredElement("board", ${board.element}));`,
    `startGamePage(getPage(${isSet ? engine : "engine"}), board);`,
    "",
  ].join("\n");
}
