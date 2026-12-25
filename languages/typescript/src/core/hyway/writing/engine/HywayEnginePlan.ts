import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayDone } from "./HywayDone.js";
import type { HywayShown } from "./HywayShown.js";

/**
 * A game's engine, worked out from its `## Engine`: what it shows and does, the functions
 * among what it does, which it works out when `asked`, the one of `does` that starts a new game, the options a host sets one by one, and the game's random:
 * `seeded` is the export that makes one from a seed and `randomType` the type it provides,
 * null and "" for a game that draws nothing. `reported` is the game's events when the engine
 * hands them to the host, or null.
 */
export interface HywayEnginePlan {
  readonly shows: readonly HywayShown[];
  readonly does: readonly HywayDone[];
  readonly asked: readonly HywayShown[];
  readonly start: HywayDone;
  readonly options: readonly HywayField[];
  readonly seeded: HywayItem | null;
  readonly randomType: string;
  readonly reported: HywayItem | null;
}
