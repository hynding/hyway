import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayLanguage } from "../../HywayLanguage.js";
import { getGameClassName } from "../engine/getGameClassName.js";
import { getFound } from "../getFound.js";
import { typeNames } from "../typeNames.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isSettingsAddress } from "./isSettingsAddress.js";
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
    ...engine.options.map(({ name: option, type }) => {
      const value = `${given}.${toCamelCase(option)}`;
      // The bindings of a Rust game take no null.
      return typeNames.isOptional(type) ? `${value} ?? undefined` : value;
    }),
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
 * What the page makes each game's engine with, for a page with settings. The Rust game stops for
 * good at options it refuses, so the TypeScript one looks at them first and says what is wrong.
 */
const getEngineMaker = (plan: HywayPagePlan, language: HywayLanguage, engine: string): string => {
  if (!engine.includes(OPTIONS)) return `() => ${engine}`;
  if (language === "typescript") return `(${OPTIONS}) => ${engine}`;
  return [
    `(${OPTIONS}) => {`,
    "// The TypeScript game says what is wrong with options that stop the Rust one for good.",
    `${getTypeScriptStart(plan, OPTIONS).engine};`,
    `return ${engine};`,
    "}",
  ].join("\n");
};

/** What takes the options a page's address sets: its imports and statement; none for a page without. */
const getAddressStart = ({ page, engine }: HywayPagePlan): Omit<EngineStart, "engine"> => {
  if (page.address.length === 0 || isSettingsAddress(page)) return { imports: [], lines: [] };
  if (page.settings.length > 0) {
    throw new RangeError(
      'hyway cannot take some options from the address of a page with settings: say "address: settings"',
    );
  }
  const names = page.address.map((name) => {
    const option = engine.options.find((taken) => taken.name === name);
    return `"${toCamelCase(getFound(option, `"${name}" among the options of the engine`).name)}"`;
  });
  const numbers = `getAddressNumbers(location.search, [${names.join(", ")}])`;
  return {
    imports: ['import { getAddressNumbers } from "hyway/web/pages/getAddressNumbers";'],
    lines: [`const ${OPTIONS} = { ...${DEFAULTS}, ...${numbers} };`],
  };
};

/**
 * The file a page loads to play the game of one language on one board: with the options it has by
 * default, changed by the page's address where the page says so, or, for a page with settings, with
 * those the page asks each game for. Throws a RangeError for an address that sets what is no option
 * of the engine, or does on a page with settings.
 */
export function getPageStartCode(
  plan: HywayPagePlan,
  language: HywayLanguage,
  { board, module }: PageStart,
): string {
  const isSet = plan.page.settings.length > 0;
  const address = getAddressStart(plan);
  const given = isSet || address.lines.length > 0 ? OPTIONS : DEFAULTS;
  const start =
    language === "rust" ? getRustStart(plan, given, module) : getTypeScriptStart(plan, given);
  const engine = isSet ? getEngineMaker(plan, language, start.engine) : start.engine;
  const checks = isSet && language === "rust" ? getTypeScriptStart(plan, given).imports : [];
  const isDefault = [...address.lines, start.engine].some((line) => line.includes(DEFAULTS));
  return [
    `import { ${board.create} } from "hyway/web/boards/${board.create}";`,
    'import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";',
    ...address.imports,
    'import { startGamePage } from "hyway/web/pages/startGamePage";',
    ...(isDefault ? [DEFAULTS_IMPORT] : []),
    ...start.imports,
    ...checks,
    'import { getPage } from "../page.ts";',
    "",
    ...start.lines,
    ...address.lines,
    ...(isSet ? [] : [`const engine = ${engine};`]),
    `const board = ${board.create}(getRequiredElement("board", ${board.element}));`,
    `startGamePage(getPage(${isSet ? engine : "engine"}), board);`,
    "",
  ].join("\n");
}
