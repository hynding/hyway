/**
 * The text of the hyway files one item is written from: its game, the game's topics (the
 * item's own and any whose items it does) and the wrappings.
 */
export interface HywaySources {
  readonly game: string;
  readonly topics: readonly string[];
  readonly wrappings: readonly string[];
}
