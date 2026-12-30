import type { HywayPage } from "../../HywayPage.js";
import { getActionStatement } from "./getActionStatement.js";
import { getKeyCode } from "./getKeyCode.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The name that stands for the arrow keys, WASD and swipes at once. */
const ARROWS = "arrows";
const DIRECTION = "direction";
/** The names that stand for one arrow key, its letter and the swipe that way. */
const DIRECTIONS = ["up", "down", "left", "right"];

/** What each way the player may point does, for a page that names some of them. */
const getPointingLines = (plan: HywayPagePlan, pointed: HywayPage["keys"]): string[] => {
  const idle = DIRECTIONS.filter((way) => pointed.every(({ name }) => name !== way));
  return [
    `onDirection: (${DIRECTION}) => {`,
    `switch (${DIRECTION}) {`,
    ...pointed.map(
      ({ name, action }) => `case "${name}": ${getActionStatement(plan, action)} break;`,
    ),
    ...idle.map((way) => `case "${way}":`),
    ...(idle.length === 0 ? [] : ["break;"]),
    "}",
    "},",
  ];
};

/**
 * What the page's keys do, and the arrow keys, their letters and swipes where it names them.
 * Throws a RangeError for a page that names the arrows both together and one by one.
 */
export function getKeyLines(plan: HywayPagePlan): string[] {
  const { keys } = plan.page;
  const arrows = keys.find(({ name }) => name === ARROWS);
  const pointed = keys.filter(({ name }) => DIRECTIONS.includes(name));
  if (arrows !== undefined && pointed.length > 0) {
    throw new RangeError(`hyway cannot have "${ARROWS}" and "${pointed[0]?.name ?? ""}" as keys`);
  }
  const presses = keys
    .filter((key) => key !== arrows && !pointed.includes(key))
    .map(
      ({ name, action }) =>
        `{ code: "${getKeyCode(name)}", press: () => { ${getActionStatement(plan, action)} } },`,
    );
  return [
    "keys: [",
    ...presses,
    "],",
    ...(arrows === undefined
      ? []
      : [
          `onDirection: (${DIRECTION}) => { ${getActionStatement(plan, arrows.action, { [DIRECTION]: DIRECTION })} },`,
        ]),
    ...(pointed.length === 0 ? [] : getPointingLines(plan, pointed)),
  ];
}
