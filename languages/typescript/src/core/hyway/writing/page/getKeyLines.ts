import type { HywayPage } from "../../HywayPage.js";
import { getActionStatement } from "./getActionStatement.js";
import { getGuardedStatement } from "./getGuardedStatement.js";
import { getKeyCode } from "./getKeyCode.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Keys = HywayPage["keys"];

/** The name that stands for the arrow keys, WASD and swipes at once. */
const ARROWS = "arrows";
const DIRECTION = "direction";
/** The names that stand for one arrow key, its letter and the swipe that way. */
const DIRECTIONS = ["up", "down", "left", "right"];

/** What a function that takes a direction takes: the snapshot too where a key has a guard to read. */
const getTaken = (keys: Keys): string =>
  keys.some(({ guard }) => guard !== null) ? `${DIRECTION}, snapshot` : DIRECTION;

/** What each way the player may point does, for a page that names some of them. */
const getPointingLines = (plan: HywayPagePlan, pointed: Keys): string[] => {
  const idle = DIRECTIONS.filter((way) => pointed.every(({ name }) => name !== way));
  return [
    `onDirection: (${getTaken(pointed)}) => {`,
    `switch (${DIRECTION}) {`,
    ...pointed.map((key) => `case "${key.name}": ${getGuardedStatement(plan, key)} break;`),
    ...idle.map((way) => `case "${way}":`),
    ...(idle.length === 0 ? [] : ["break;"]),
    "}",
    "},",
  ];
};

/** A key and what it does, and the condition under which it can be pressed where it has one. */
const getPressLine = (
  plan: HywayPagePlan,
  { name, action, guard }: HywayPage["keys"][number],
): string => {
  const canPress =
    guard === null
      ? ""
      : `canPress: (snapshot) => ${plan.expressions.getCondition(guard.condition, guard.word)}, `;
  const press = `press: () => { ${getActionStatement(plan, action)} }`;
  return `{ code: "${getKeyCode(name)}", ${canPress}${press} },`;
};

/**
 * What the page's keys do, and the arrow keys, their letters and swipes where it names them.
 * Throws a RangeError for a page that names the arrows both together and one by one.
 */
export function getKeyLines(plan: HywayPagePlan): string[] {
  const { keys } = plan.page;
  const arrows = keys.filter(({ name }) => name === ARROWS);
  const pointed = keys.filter(({ name }) => DIRECTIONS.includes(name));
  if (arrows.length > 0 && pointed.length > 0) {
    throw new RangeError(`hyway cannot have "${ARROWS}" and "${pointed[0]?.name ?? ""}" as keys`);
  }
  const pressed = keys.filter((key) => !arrows.includes(key) && !pointed.includes(key));
  return [
    "keys: [",
    ...pressed.map((key) => getPressLine(plan, key)),
    "],",
    ...arrows.map((key) => {
      const statement = getGuardedStatement(plan, key, { [DIRECTION]: DIRECTION });
      return `onDirection: (${getTaken(arrows)}) => { ${statement} },`;
    }),
    ...(pointed.length === 0 ? [] : getPointingLines(plan, pointed)),
  ];
}
