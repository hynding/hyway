import { getTypeScriptImportLines } from "../getTypeScriptImportLines.js";
import { getUsedImports } from "../getUsedImports.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { getKeptLines } from "./getKeptLines.js";
import { getOverlayLines } from "./getOverlayLines.js";
import { getPageItemBlocks } from "./getPageItemBlocks.js";
import { getPageLines } from "./getPageLines.js";
import { getPictureLines } from "./getPictureLines.js";
import { getSceneLines } from "./getSceneLines.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

const GAME_MODULE = "../typescript/src/index.ts";
const ENGINE_MODULE = "./engine.ts";
const PAGE_VALUES = ["getPosedFrame", "getPoseTicks"];
const PAGE_TYPES = ["BoardScene", "BoardSprite", "GamePage", "PageOverlay", "PosedPicture"];
const DEFAULTS = "DEFAULT_OPTIONS";

/** What the page imports of the game: `types`, and the options a page with settings starts with. */
const getGameImportLines = (types: readonly string[], code: string): string[] => {
  if (code.includes(DEFAULTS)) {
    const names = [DEFAULTS, ...types.map((name) => `type ${name}`)];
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
const getImportLines = ({ game, expressions }: HywayPagePlan, code: string): string[] => {
  const getTypeName = (phrase: string): string => expressions.getTypeName(phrase);
  const values = getUsedImports(game, code, getTypeName).filter((used) => !used.isType);
  return [
    ...getTypeScriptImportLines(values, "import"),
    getPageImportLine(code),
    ...getGameImportLines(getGameTypeNames(game, code, getTypeName), code),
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
  const [kept = "", pictures = "", ...written] = [
    getKeptLines,
    getPictureLines,
    getOverlayLines,
    getSceneLines,
    getPageLines,
  ].map((getLines) => getLines(plan).join("\n"));
  const blocks = [kept, pictures, ...items, ...written].filter((block) => block !== "");
  const imports = getImportLines(plan, blocks.join("\n\n"));
  return [imports.join("\n"), ...blocks].join("\n\n").concat("\n");
}
