import type { HywayItem } from "../HywayItem.js";

/**
 * What a writer needs to write one item: the item, the game's state and options, every
 * item it may call or name (by phrase), the names its language's layout sets, and the type
 * of each name the item's sentences have introduced so far (`locals`, which a writer fills
 * as it goes).
 */
export interface HywayScope {
  readonly item: HywayItem;
  readonly state: HywayItem;
  readonly options: HywayItem;
  readonly items: ReadonlyMap<string, HywayItem>;
  readonly names: Readonly<Record<string, string>>;
  readonly locals: Map<string, string>;
}
