import type { HywayPage } from "../../HywayPage.js";
import { getActionStatement } from "./getActionStatement.js";
import { getGuardedStatement } from "./getGuardedStatement.js";
import { getKeyCode } from "./getKeyCode.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Keys = HywayPage["keys"];

/** The name that stands for the arrow keys, WASD and swipes at once. */
const ARROWS = "arrows";
const DIRECTION = "direction";
/** The name that stands for where the arrow keys and WASD point as they are held. */
const HELD_ARROWS = "arrows held";
const HELD = "held";
/** The names that stand for one arrow key, its letter and the swipe that way. */
const DIRECTIONS = ["up", "down", "left", "right"];

/** What a function that takes `given` takes: the snapshot too where a key has a guard to read. */
const getTaken = (given: string, keys: Keys): string =>
  keys.some(({ guard }) => guard !== null) ? `${given}, snapshot` : given;

/** What each way the player may point does, for a page that names some of them. */
const getPointingLines = (plan: HywayPagePlan, pointed: Keys): string[] => {
  const idle = DIRECTIONS.filter((way) => pointed.every(({ name }) => name !== way));
  return [
    `onDirection: (${getTaken(DIRECTION, pointed)}) => {`,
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

/** Refuses a page that says in more than one of these ways what the arrow keys do. */
const refuseOtherArrows = (ways: readonly Keys[]): void => {
  const [one, other] = ways.flatMap(([first]) => (first === undefined ? [] : [first.name]));
  if (one !== undefined && other !== undefined) {
    throw new RangeError(`hyway cannot have "${one}" and "${other}" as keys`);
  }
};

/**
 * What the page's keys do, and the arrow keys, their letters and swipes where it names them.
 * Throws a RangeError for a page that names the arrows in two ways: together, held or one by one.
 */
export function getKeyLines(plan: HywayPagePlan): string[] {
  const { keys } = plan.page;
  const arrows = keys.filter(({ name }) => name === ARROWS);
  const held = keys.filter(({ name }) => name === HELD_ARROWS);
  const pointed = keys.filter(({ name }) => DIRECTIONS.includes(name));
  refuseOtherArrows([arrows, held, pointed]);
  const pressed = keys.filter((key) => ![arrows, held, pointed].some((way) => way.includes(key)));
  return [
    "keys: [",
    ...pressed.map((key) => getPressLine(plan, key)),
    "],",
    ...arrows.map((key) => {
      const statement = getGuardedStatement(plan, key, { [DIRECTION]: DIRECTION });
      return `onDirection: (${getTaken(DIRECTION, arrows)}) => { ${statement} },`;
    }),
    ...held.map((key) => {
      const statement = getGuardedStatement(plan, key, { [HELD]: "vector" });
      return `onHeldArrows: (${getTaken(HELD, held)}) => { ${statement} },`;
    }),
    ...(pointed.length === 0 ? [] : getPointingLines(plan, pointed)),
  ];
}
