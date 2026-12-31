import { getTypeScriptImportLines } from "../getTypeScriptImportLines.js";
import { getUsedImports } from "../getUsedImports.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { getGameValueNames } from "./getGameValueNames.js";
import { getKeptLines } from "./getKeptLines.js";
import { getOverlayLines } from "./getOverlayLines.js";
import { getPageItemBlocks } from "./getPageItemBlocks.js";
import { getPageLines } from "./getPageLines.js";
import { getPictureLines } from "./getPictureLines.js";
import { getSceneLines } from "./getSceneLines.js";
import { getSettingReaderLines } from "./getSettingReaderLines.js";
import { getViewActionBlocks } from "./getViewActionBlocks.js";
import { getViewLines } from "./getViewLines.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

const GAME_MODULE = "../typescript/src/index.ts";
const ENGINE_MODULE = "./engine.ts";
const PAGE_VALUES = ["getPosedFrame", "getPoseTicks"];
const PAGE_TYPES = [
  "BoardScene",
  "BoardSprite",
  "GamePage",
  "PageOverlay",
  "PosedPicture",
  "SettingsForm",
];
const DEFAULTS = "DEFAULT_OPTIONS";

/**
 * What the page imports of the game: `types`, the constants and functions it `uses`, and the options
 * a page with settings starts with.
 */
const getGameImportLines = (
  types: readonly string[],
  uses: readonly string[],
  code: string,
): string[] => {
  const values = [...(code.includes(DEFAULTS) ? [DEFAULTS] : []), ...uses];
  if (values.length > 0) {
    const names = [...values, ...types.map((name) => `type ${name}`)];
    return [`import { ${names.join(", ")} } from "${GAME_MODULE}";`];
  }
  return types.length === 0 ? [] : [`import type { ${types.join(", ")} } from "${GAME_MODULE}";`];
};

/** What the page imports of the library for pages: its types, and what poses a picture. */
const getPageImportLine = (code: string): string => {
  const values = PAGE_VALUES.filter((name) => code.includes(name));
  const types = PAGE_TYPES.filter((name) => code.includes(name));
  if (values.length === 0) return `import type { ${types.join(", ")} } from "hyway/web";`;
  const names = [...values, ...types.map((name) => `type ${name}`)];
  return `import { ${names.join(", ")} } from "hyway/web";`;
};

/** What the written `code` imports: from the library, the game and its engine, in that order. */
const getImportLines = (plan: HywayPagePlan, code: string): string[] => {
  const { game, expressions } = plan;
  const getTypeName = (phrase: string): string => expressions.getTypeName(phrase);
  const uses = getUsedImports(game, code, getTypeName).filter((used) => used.module !== "");
  const values = uses.filter((used) => !used.isType);
  // A type of the library comes from there: the game hands on only those its own code names.
  const types = uses.filter((used) => used.isType);
  const fromLibrary = new Set(types.map((used) => used.local));
  const fromGame = getGameTypeNames(game, code, getTypeName).filter(
    (name) => !fromLibrary.has(name),
  );
  return [
    ...getTypeScriptImportLines(values, "import"),
    ...getTypeScriptImportLines(types, "import type"),
    getPageImportLine(code),
    ...getGameImportLines(fromGame, getGameValueNames(plan, code), code),
    `import type { Engine, Snapshot } from "${ENGINE_MODULE}";`,
  ];
};

/**
 * A game's page in TypeScript, for `startGamePage` of `hyway/web`: what it keeps, its pictures, its
 * own items, its overlay, the scene its board shows, and what its buttons, keys and clock do to the engine.
 * Throws a RangeError for a value or an action the engine does not have.
 */
export function getPageCode(plan: HywayPagePlan): string {
  const items = getPageItemBlocks(plan);
  const [kept = "", view = "", pictures = "", ...written] = [
    getKeptLines,
    getViewLines,
    getPictureLines,
    getOverlayLines,
    getSceneLines,
    getSettingReaderLines,
    getPageLines,
  ].map((getLines) => getLines(plan).join("\n"));
  const actions = getViewActionBlocks(plan, [...items, ...written].join("\n"));
  const blocks = [kept, view, pictures, ...actions, ...items, ...written].filter(
    (block) => block !== "",
  );
  const imports = getImportLines(plan, blocks.join("\n\n"));
  return [imports.join("\n"), ...blocks].join("\n\n").concat("\n");
}
