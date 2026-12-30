import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";

/**
 * The state a page has beside its game's: its own `fields`, the creation that gives them when a
 * game starts, and the `options` the player may choose that the game knows nothing of. Its
 * transition `step` takes in each event, of the type `eventType`, once it has played out.
 */
export interface HywayPageView {
  readonly fields: readonly HywayField[];
  readonly start: HywayItem;
  readonly options: readonly HywayField[];
  readonly step: HywayItem;
  readonly eventType: string;
}
