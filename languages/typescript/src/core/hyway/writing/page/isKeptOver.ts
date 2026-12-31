import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isGoingOn } from "./isGoingOn.js";

/**
 * Whether what the page keeps holds after the engine does `phrase`, whatever that does: in a game
 * that goes on by itself, an action that never reports changes nothing of it, unless it starts
 * another game.
 */
export const isKeptOver = (plan: HywayPagePlan, phrase: string): boolean => {
  const done = plan.engine.does.find(({ name }) => name === phrase);
  return done !== undefined && isGoingOn(plan) && !done.isReporting && !done.isStarting;
};
