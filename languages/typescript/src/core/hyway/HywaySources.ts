import type { HywayLanguage } from "./HywayLanguage.js";

/**
 * The text of the files one item is written from: its game, the game's topics (the item's
 * own and any whose items it does), the wrappings and each language's map.
 */
export interface HywaySources {
  readonly maps: Readonly<Record<HywayLanguage, string>>;
  readonly game: string;
  readonly topics: readonly string[];
  readonly wrappings: readonly string[];
}
