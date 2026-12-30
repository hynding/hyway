import type { HywayExpression } from "./HywayExpression.js";

/**
 * One option the player may start another game with. `group` heads the settings it stands among, ""
 * for none, and `label` is what the player reads. A number goes `from` one number `to` another, and
 * may be nothing beside a box that reads `without`, "" for one that is always there. One with a
 * `shown` is there only while that holds.
 */
export interface HywayPageSetting {
  readonly group: string;
  readonly label: readonly (string | HywayExpression)[];
  readonly option: string;
  readonly range: { readonly from: HywayExpression; readonly to: HywayExpression } | null;
  readonly without: string;
  readonly shown: HywayExpression | null;
}
