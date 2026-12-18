/** Returns a value in [0, 1). */
export type Rng = () => number;

/** One of the two pens a herd lives in. */
export type Pen = "left" | "right";

/** What a critter is, and what a player or the shepherd says it is: a pen's herd, or a stray. */
export type Kind = Pen | "stray";

/** A critter's size, hue and spots, each between 0 and 1, in that order. */
export type Features = readonly number[];

/** A critter: how it looks and what it really is. */
export interface Critter {
  readonly features: Features;
  readonly kind: Kind;
}

export type GameStatus = "playing" | "won" | "lost" | "tied";

export interface Options {
  /** Critters to sort before the game ends, 1 to 50. */
  rounds?: number;
  /** Critters in each pen at the start, 2 to 20. */
  penSize?: number;
  /** Chance that the next critter is a stray, 0 to 1. */
  strayChance?: number;
  /** How far a herd's critters stray from the herd's look in each feature, 0 to 0.3. */
  spread?: number;
}

/** What the shepherd says a critter is, and how unusual it looked to the shepherd's isolation forest. */
export interface ShepherdGuess {
  readonly choice: Kind;
  readonly anomalyScore: number;
}

export interface GameState {
  readonly options: Required<Options>;
  /** The look of the left and the right herd, in that order. */
  readonly herds: readonly Features[];
  /** Every critter known to be in a pen, in the order they arrived. */
  readonly pens: readonly Critter[];
  /** The critter waiting to be sorted. */
  readonly critter: Critter;
  /** The round being played, from 1 up to the rounds option. */
  readonly round: number;
  readonly playerScore: number;
  readonly shepherdScore: number;
  readonly status: GameStatus;
}

export type GameEvent =
  | {
      readonly type: "sorted";
      readonly choice: Kind;
      readonly shepherdChoice: Kind;
      readonly kind: Kind;
      readonly anomalyScore: number;
    }
  | { readonly type: "penned"; readonly pen: Pen }
  | { readonly type: "over"; readonly status: GameStatus };

export interface SortResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
