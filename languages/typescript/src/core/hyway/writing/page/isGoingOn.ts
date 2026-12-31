import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isReadingEvents } from "./isReadingEvents.js";

/**
 * Whether the page reads the events of a game that goes on by itself, at a steady pace. What was
 * reported then holds until something else is, whatever the player does meanwhile.
 */
export const isGoingOn = (plan: Pick<HywayPagePlan, "page" | "kept" | "view">): boolean =>
  plan.page.clock?.pace === "steady" && isReadingEvents(plan);
