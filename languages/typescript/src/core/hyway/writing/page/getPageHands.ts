import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What a function beside the page takes to have the engine do something, and what it is handed. */
interface PageHands {
  readonly taken: string;
  readonly given: string;
}

/** The parameters after the snapshot of a function whose code does something to the game. */
export const getPageHands = ({ kept, view }: HywayPagePlan): PageHands => {
  if (view !== null) return { taken: "change: Change", given: "change" };
  return kept === null
    ? { taken: "engine: Engine", given: "engine" }
    : { taken: "engine: Engine, report: Report", given: "engine, report" };
};
