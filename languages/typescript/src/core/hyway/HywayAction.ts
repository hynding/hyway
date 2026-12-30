import type { HywayExpression } from "./HywayExpression.js";

/**
 * What a player has the engine do: its `phrase` and the values it is handed
 * (`select queue with place`), none where whatever does it brings them itself.
 */
export interface HywayAction {
  readonly phrase: string;
  readonly inputs: readonly HywayExpression[];
}
