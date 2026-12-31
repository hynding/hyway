import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether the page reads the events an action reports. */
export const isReadingEvents = ({ kept, view }: Pick<HywayPagePlan, "kept" | "view">): boolean =>
  view !== null || (kept !== null && kept.eventType !== "");
