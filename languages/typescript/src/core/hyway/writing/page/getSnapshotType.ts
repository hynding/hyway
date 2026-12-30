import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What the written code calls a snapshot: a `View` where the page has more beside its game's. */
export const getSnapshotType = ({ kept, view }: Pick<HywayPagePlan, "kept" | "view">): string =>
  kept === null && view === null ? "Snapshot" : "View";
