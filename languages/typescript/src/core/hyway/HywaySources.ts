/** The text of the hyway files one item is written from: its game, its topic and the wrappings. */
export interface HywaySources {
  readonly game: string;
  readonly topic: string;
  readonly wrappings: readonly string[];
}
