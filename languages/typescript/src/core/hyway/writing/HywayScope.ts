import type { HywayItem } from "../HywayItem.js";

/**
 * What a writer needs to write one item: the item, the game's state and options, every
 * item it may call or name (by phrase), and the names its language's layout sets.
 */
export interface HywayScope {
  readonly item: HywayItem;
  readonly state: HywayItem;
  readonly options: HywayItem;
  readonly items: ReadonlyMap<string, HywayItem>;
  readonly names: Readonly<Record<string, string>>;
}
