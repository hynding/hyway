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
const DEFAULTS_IMPORT = `import { ${DEFAULTS} } from "../../typescript/src/index.ts";`;

/** What a file imports beside the library, and the statements that make its `engine`. */
interface EngineStart {
  readonly imports: readonly string[];
  readonly lines: readonly string[];
}

const getTypeScriptStart = ({ engine }: HywayPagePlan): EngineStart => {
  const random = engine.randomType === "" ? "" : ", Math.random";
  return {
    imports: [DEFAULTS_IMPORT, 'import { createTypeScriptEngine } from "../engine-typescript.ts";'],
    lines: [`const engine = createTypeScriptEngine(${DEFAULTS}${random});`],
  };
};

const getRustStart = ({ game, engine }: HywayPagePlan, module: string): EngineStart => {
  const name = getGameClassName(game.file.title);
  const values = [
    ...(engine.seeded === null ? [] : ["Date.now() >>> 0"]),
    ...engine.options.map((option) => `${DEFAULTS}.${toCamelCase(option.name)}`),
  ];
  return {
    imports: [
      ...(engine.options.length === 0 ? [] : [DEFAULTS_IMPORT]),
      `import init, { ${name} } from "../wasm/${module}.js";`,
      'import { createRustEngine } from "../engine-rust.ts";',
    ],
    lines: ["await init();", `const engine = createRustEngine(new ${name}(${values.join(", ")}));`],
  };
};

/** The file a page loads to play the game of one language on one board, with the options it has by default. */
export function getPageStartCode(
  plan: HywayPagePlan,
  language: HywayLanguage,
  { board, module }: PageStart,
): string {
  const start = language === "rust" ? getRustStart(plan, module) : getTypeScriptStart(plan);
  return [
    `import { ${board.create} } from "hyway/web/boards/${board.create}";`,
    'import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";',
    'import { startGamePage } from "hyway/web/pages/startGamePage";',
    ...start.imports,
    'import { getPage } from "../page.ts";',
    "",
    ...start.lines,
    `const board = ${board.create}(getRequiredElement("board", ${board.element}));`,
    "startGamePage(getPage(engine), board);",
    "",
  ].join("\n");
}
