import type { HywayPage } from "../../HywayPage.js";
import { getActionStatement } from "./getActionStatement.js";
import { getDigits } from "./getDigits.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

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
  { game, expressions, kept }: HywayPagePlan,
  { amount, condition }: Clock,
): string[] => {
  const digits = getDigits(game, amount);
  if (digits === null) {
    throw new RangeError(
      'hyway cannot tick "each second" so often: that is no number of the game\'s',
    );
  }
  if (kept !== null && kept.eventType !== "") {
    throw new RangeError(
      'hyway cannot tick "each second" on a page that reads events: one frame may take several ticks',
    );
  }
  const running =
    condition === null
      ? "() => true"
      : `(snapshot) => ${expressions.getCondition(condition, "when")}`;
  return [`stepMs: ${MS_PER_SECOND} / ${digits},`, `isRunning: ${running},`];
};

/**
 * What ticks for the game, among what the page's function returns; none for a page without a
 * clock. Throws a RangeError for a steady clock whose pace is no number written out nor a constant
 * of the game, and for one on a page that reads events, since a frame may take several ticks.
 */
export function getClockLines(plan: HywayPagePlan): string[] {
  const { clock } = plan.page;
  if (clock === null) return [];
  const pace = clock.pace === "steady" ? getSteadyLines(plan, clock) : getWaitingLines(plan, clock);
  return ["clock: {", ...pace, `tick: () => { ${getActionStatement(plan, TICK)} },`, "},"];
}
