import type { HywayPage } from "../../HywayPage.js";
import { getActionStatement } from "./getActionStatement.js";
import { getDigits } from "./getDigits.js";
import { getEngineAction } from "./getEngineAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isGoingOn } from "./isGoingOn.js";

type Clock = NonNullable<HywayPage["clock"]>;

const TICK = { phrase: "tick", inputs: [] };
const MS_PER_SECOND = "1000";

/** A clock that waits after each tick for as long as the game then says. */
const getWaitingLines = (
  { expressions }: HywayPagePlan,
  { amount, condition }: Clock,
): string[] => {
  const delay = expressions.getValue(amount, "");
  const held =
    condition === null ? delay : `${expressions.getCondition(condition, "when")} ? ${delay} : null`;
  return [`getDelay: (snapshot) => ${held},`];
};

/** A clock that ticks so often each second, whatever the page takes to draw. */
const getSteadyLines = (
  { game, expressions }: HywayPagePlan,
  { amount, condition }: Clock,
): string[] => {
  const digits = getDigits(game, amount);
  if (digits === null) {
    throw new RangeError(
      'hyway cannot tick "each second" so often: that is no number of the game\'s',
    );
  }
  const running =
    condition === null
      ? "() => true"
      : `(snapshot) => ${expressions.getCondition(condition, "when")}`;
  return [`stepMs: ${MS_PER_SECOND} / ${digits},`, `isRunning: ${running},`];
};

/** What a tick does. One frame may take several, and what they all report is then shown at once. */
const getTickLine = (plan: HywayPagePlan): string => {
  const tick = getActionStatement(plan, TICK);
  if (!isGoingOn(plan) || !getEngineAction(plan, TICK.phrase).isReporting) {
    return `tick: () => { ${tick} },`;
  }
  return "tickTimes: (times) => { report(Array.from({ length: times }, () => engine.tick()).flat()); },";
};

/**
 * What ticks for the game, among what the page's function returns; none for a page without a
 * clock. Throws a RangeError for a steady clock whose pace is no number written out nor a constant
 * of the game.
 */
export function getClockLines(plan: HywayPagePlan): string[] {
  const { clock } = plan.page;
  if (clock === null) return [];
  const pace = clock.pace === "steady" ? getSteadyLines(plan, clock) : getWaitingLines(plan, clock);
  return ["clock: {", ...pace, getTickLine(plan), "},"];
}
