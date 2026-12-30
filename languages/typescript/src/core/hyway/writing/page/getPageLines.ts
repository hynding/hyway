import type { HywayPagePlan } from "./HywayPagePlan.js";
import { getActionStatement } from "./getActionStatement.js";
import { getClockLines } from "./getClockLines.js";
import { getControlId } from "./getControlId.js";
import { getGuardedStatement } from "./getGuardedStatement.js";
import { getKeepingLines } from "./getKeepingLines.js";
import { getKeyLines } from "./getKeyLines.js";
import { getPageHands } from "./getPageHands.js";
import { getPlayLines } from "./getPlayLines.js";
import { getQuestionLines } from "./getQuestionLines.js";
import { getSettingLines } from "./getSettingLines.js";
import { getShownLines } from "./getShownLines.js";
import { hasPressedPicture } from "./hasPressedPicture.js";

const getButtonLines = (plan: HywayPagePlan): string[] => {
  const { buttons, controls } = plan.page;
  const doing = [...buttons, ...controls].filter(
    ({ answer, kept, played }) => answer === null && kept === null && played === null,
  );
  return [
    "buttons: {",
    ...doing.map(
      ({ name, action }) =>
        `"${getControlId(name)}": () => { ${getActionStatement(plan, action)} },`,
    ),
    "},",
  ];
};

const getLeavingLines = (plan: HywayPagePlan): string[] => {
  const { leaving } = plan.page;
  if (leaving === null) return [];
  const taken = leaving.guard === null ? "" : "snapshot";
  return [`onLeave: (${taken}) => { ${getGuardedStatement(plan, leaving)} },`];
};

/** The page's `name` as the function of that name, handed the engine to do something to it. */
const getHandedEntry = (plan: HywayPagePlan, name: string): string =>
  `${name}: (snapshot) => ${name}(snapshot, ${getPageHands(plan).given}),`;

const getSceneEntry = (plan: HywayPagePlan): string =>
  hasPressedPicture(plan) ? getHandedEntry(plan, "getScene") : "getScene,";

const getOverlayEntry = (plan: HywayPagePlan): string[] => {
  const { overlay } = plan.page;
  if (overlay === null) return [];
  const hasButton = overlay.rows.some(({ button }) => button !== null);
  return [hasButton ? getHandedEntry(plan, "getOverlay") : "getOverlay,"];
};

/** The head of the page's function. A page with settings makes the engine of each game itself. */
const getOpeningLines = ({ page, kept, expressions, game }: HywayPagePlan): string[] => {
  const type = kept === null ? "Snapshot" : "View";
  if (page.settings.length === 0) {
    return [`export function getPage(engine: Engine): GamePage<${type}> {`];
  }
  const options = expressions.getTypeName(game.options.phrase);
  return [
    `export function getPage(createEngine: (options: ${options}) => Engine): GamePage<${type}> {`,
    "let engine = createEngine(DEFAULT_OPTIONS);",
  ];
};

/** The function that gives a game's page: what it shows of a snapshot, and what the player does. */
export const getPageLines = (plan: HywayPagePlan): string[] => [
  "/** The game's page over the engine of either language: what it shows, and what a player does. */",
  ...getOpeningLines(plan),
  ...getKeepingLines(plan),
  "return {",
  plan.kept === null ? "getSnapshot: () => engine.snapshot()," : "getSnapshot: getView,",
  getSceneEntry(plan),
  ...getShownLines(plan),
  ...getOverlayEntry(plan),
  ...getButtonLines(plan),
  ...getQuestionLines(plan),
  ...getPlayLines(plan),
  ...getSettingLines(plan),
  ...getKeyLines(plan),
  ...getClockLines(plan),
  ...getLeavingLines(plan),
  "};",
  "}",
];
