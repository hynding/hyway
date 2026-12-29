import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";
import type { HywayPage } from "../../HywayPage.js";
import { getPictureUrl } from "../getPictureUrl.js";
import { getTypeOf } from "../getTypeOf.js";
import { getTypeScriptImportLines } from "../getTypeScriptImportLines.js";
import { getUsedImports } from "../getUsedImports.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { typeNames } from "../typeNames.js";
import { getActionCall } from "./getActionCall.js";
import { getKeyCode } from "./getKeyCode.js";
import { getOverlayLines } from "./getOverlayLines.js";
import { getPageItemBlocks } from "./getPageItemBlocks.js";
import { getQuestionLines } from "./getQuestionLines.js";
import { getSceneLines } from "./getSceneLines.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

const GAME_MODULE = "../typescript/src/index.ts";
const ENGINE_MODULE = "./engine.ts";
const PAGE_TYPES = ["BoardScene", "BoardSprite", "GamePage", "PageOverlay"];
/** The name that stands for the arrow keys, WASD and swipes at once. */
const ARROWS = "arrows";
const DIRECTION = "direction";
const TICK = "tick";
/** What a page shows for a number that is not there. */
const NOTHING = "–";
const SNAPSHOT = /\bsnapshot\b/;

const getAction = (call: string): string => `() => { ${call}; }`;

/** An object of `entries`, taken from the snapshot when one of them reads it. */
const getSnapshotRead = (entries: readonly string[]): string => {
  const isRead = entries.some((entry) => SNAPSHOT.test(entry));
  return `(${isRead ? "snapshot" : ""}) => ({ ${entries.join(", ")} })`;
};

/** The numbers beside the board. One that may be nothing is a dash while it is. */
const getTextLines = ({ page, scope, expressions }: HywayPagePlan): string[] => {
  const texts = page.shows.map(({ label, source }) => {
    const value = expressions.getValue(source, "");
    const type = getTypeOf(scope, source);
    if (!typeNames.isNumber(typeNames.getPresent(type))) {
      throw new RangeError(`hyway cannot show "${label}" on a page: it is no number`);
    }
    const missing = typeNames.isOptional(type) ? `${value} === null ? "${NOTHING}" : ` : "";
    return `"${toHyphenated(label)}": ${missing}String(${value})`;
  });
  return [`getTexts: ${getSnapshotRead(texts)},`];
};

/** The pictures that change with the game; the others are in the page itself. */
const getPictureLines = ({ page, expressions }: HywayPagePlan): string[] => {
  const pictures = page.buttons.flatMap(({ name, instead }) => {
    if (instead === null) return [];
    const condition = expressions.getCondition(instead.condition, "when");
    const urls = [instead.picture, `icon ${name}`].map((picture) => `"${getPictureUrl(picture)}"`);
    return [`"${toHyphenated(name)}-icon": ${condition} ? ${urls.join(" : ")}`];
  });
  return [`getPictures: ${getSnapshotRead(pictures)},`];
};

const getControlLines = (plan: HywayPagePlan): string[] => {
  const { buttons, keys } = plan.page;
  const arrows = keys.find(({ name }) => name === ARROWS);
  const steer =
    arrows === undefined ? null : getActionCall(plan, arrows.action, { [DIRECTION]: DIRECTION });
  return [
    "buttons: {",
    ...buttons
      .filter(({ answer }) => answer === null)
      .map(
        ({ name, action }) =>
          `"${toHyphenated(name)}": ${getAction(getActionCall(plan, action, {}))},`,
      ),
    "},",
    ...getQuestionLines(plan),
    "keys: [",
    ...keys
      .filter((key) => key !== arrows)
      .map(({ name, action }) => {
        const press = getAction(getActionCall(plan, action, {}));
        return `{ code: "${getKeyCode(name)}", press: ${press} },`;
      }),
    "],",
    ...(steer === null ? [] : [`onDirection: (${DIRECTION}) => { ${steer}; },`]),
  ];
};

const getClockLines = (plan: HywayPagePlan): string[] => {
  const { page, expressions } = plan;
  if (page.clock === null) return [];
  const { delay, condition } = page.clock;
  const value = expressions.getValue(delay, "");
  const kept =
    condition === null ? value : `${expressions.getCondition(condition, "when")} ? ${value} : null`;
  return [
    "clock: {",
    `getDelay: (snapshot) => ${kept},`,
    `tick: ${getAction(getActionCall(plan, TICK, {}))},`,
    "},",
  ];
};

const getLeavingLines = (plan: HywayPagePlan): string[] => {
  const { page, expressions } = plan;
  if (page.leaving === null) return [];
  const { action, guard } = page.leaving;
  const call = getActionCall(plan, action, {});
  if (guard === null) return [`onLeave: ${getAction(call)},`];
  const condition = expressions.getCondition(guard.condition, guard.word);
  return [`onLeave: (snapshot) => { if (${condition}) ${call}; },`];
};

/** The page's `getOverlay`: the function of that name, handed the engine where it takes one. */
const getOverlayEntry = ({ overlay }: HywayPage): string[] => {
  if (overlay === null) return [];
  const hasButton = overlay.rows.some(({ button }) => button !== null);
  return [hasButton ? "getOverlay: (snapshot) => getOverlay(snapshot, engine)," : "getOverlay,"];
};

const getPageLines = (plan: HywayPagePlan): string[] => {
  return [
    "/** The game's page over the engine of either language: what it shows, and what a player does. */",
    "export function getPage(engine: Engine): GamePage<Snapshot> {",
    "return {",
    "getSnapshot: () => engine.snapshot(),",
    "getScene,",
    ...getTextLines(plan),
    ...getPictureLines(plan),
    ...getOverlayEntry(plan.page),
    ...getControlLines(plan),
    ...getClockLines(plan),
    ...getLeavingLines(plan),
    "};",
    "}",
  ];
};

/**
 * A game's page in TypeScript, for `startGamePage` of `hyway/web`: its own items, its overlay, the scene its
 * board shows, and what its buttons, keys and clock do to the engine. Throws a RangeError for a
 * value or an action the engine does not have.
 */
export function getPageCode(plan: HywayPagePlan): string {
  const { game, expressions } = plan;
  const items = getPageItemBlocks(plan);
  const written = [getOverlayLines(plan), getSceneLines(plan), getPageLines(plan)]
    .filter((lines) => lines.length > 0)
    .map((lines) => lines.join("\n"));
  const blocks = [...items, ...written];
  const code = blocks.join("\n\n");
  const getTypeName = (phrase: string): string => expressions.getTypeName(phrase);
  const values = getUsedImports(game, code, getTypeName).filter((used) => !used.isType);
  const types = getGameTypeNames(game, code, getTypeName);
  const pageTypes = PAGE_TYPES.filter((name) => code.includes(name));
  const imports = [
    ...getTypeScriptImportLines(values, "import"),
    `import type { ${pageTypes.join(", ")} } from "hyway/web";`,
    ...(types.length === 0 ? [] : [`import type { ${types.join(", ")} } from "${GAME_MODULE}";`]),
    `import type { Engine, Snapshot } from "${ENGINE_MODULE}";`,
  ];
  return [imports.join("\n"), ...blocks].join("\n\n").concat("\n");
}
