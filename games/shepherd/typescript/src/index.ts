/**
 * Shepherd: sort each critter that wanders up into the left pen, the right pen, or away as a
 * stray, against a shepherd who learns the herds with a random forest and spots strays with an
 * isolation forest. Turn-based, pure and UI-agnostic: `sort` gives the events to animate.
 */

import {
  getAnomalyScore,
  getCountedItems,
  getEuclideanDistance,
  getIsolationForest,
  getMean,
  getRandomBoolean,
  getRandomForest,
  getRandomForestPrediction,
  getRandomNumber,
  getRequiredItem,
  getRetriedResult,
} from "hyway/core";

export type Rng = () => number;

/** How many features a look has: size, hue and spots. */
export const FEATURE_COUNT = 3;

/** The fewest critters a game brings. */
export const MIN_ROUNDS = 1;

/** The most critters a game brings. */
export const MAX_ROUNDS = 50;

/** The fewest critters a pen starts with. */
export const MIN_PEN_SIZE = 2;

/** The most critters a pen starts with. */
export const MAX_PEN_SIZE = 20;

/** The furthest a herd's critters may stray from the herd's look. */
export const MAX_SPREAD = 0.3;

/** Draws allowed to find looks that are different enough before giving up. */
const MAX_DRAWS = 50;

/** How far a herd's look stays from the ends of every feature. */
const HERD_MARGIN = 0.2;

/** How different the two herds look at least: the distance between their looks. */
const MIN_HERD_DISTANCE = 0.45;

/** How different a stray looks from each herd at least. */
const MIN_STRAY_DISTANCE = 0.35;

/** The chance that a critter of a herd comes from the right herd rather than the left. */
const RIGHT_HERD_CHANCE = 0.5;

/** Trees in the shepherd's random forest. */
const SHEPHERD_TREE_COUNT = 25;

/** Trees in the shepherd's isolation forest. */
const ISOLATION_TREE_COUNT = 50;

/** The anomaly score at which the shepherd calls a critter a stray. */
const STRAY_SCORE = 0.58;

export interface Options {
  /** Critters to sort before the game ends, 1 to 50. */
  rounds: number;
  /** Critters in each pen at the start, 2 to 20. */
  penSize: number;
  /** Chance that the next critter is a stray, 0 to 1. */
  strayChance: number;
  /** How far a herd's critters stray from the herd's look in each feature, 0 to 0.3. */
  spread: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  rounds: 10,
  penSize: 10,
  strayChance: 0.25,
  spread: 0.1,
};

/** What a critter is, and what the player or the shepherd says it is. */
export type Kind = "left" | "right" | "stray";

/** Whether the game is still being played, and for whom it ended. */
export type GameStatus = "playing" | "won" | "lost" | "tied";

/** How a critter looks and what it really is. */
export interface Critter {
  /** Its size, hue and spots, each between 0 and 1, in that order. */
  look: number[];
  kind: Kind;
}

/** A critter of each herd that looks just as its herd does. */
export interface HerdPair {
  left: Critter;
  right: Critter;
}

/** What sorting reports, for the renderer to animate. */
export type GameEvent =
  | { type: "sorted"; choice: Kind; shepherdChoice: Kind; kind: Kind; anomalyScore: number }
  | { type: "penned"; pen: Kind }
  | { type: "over"; status: GameStatus };

export interface GameState {
  options: Options;
  herds: HerdPair;
  /** Every critter known to be in a pen, in the order they arrived. */
  pens: Critter[];
  /** The critter waiting to be sorted. */
  critter: Critter;
  /** The round being played, from 1 up to the rounds option. */
  round: number;
  playerScore: number;
  shepherdScore: number;
  /** What the shepherd said the last critter was, once one is sorted. */
  shepherdChoice: Kind | null;
  status: GameStatus;
}

export interface SortResult {
  state: GameState;
  events: GameEvent[];
}

/** A look with each feature at random from `low` up to `high`. */
function getDrawnLook(low: number, high: number, random: Rng): number[] {
  return getCountedItems(FEATURE_COUNT, () => getRandomNumber(low, high, random));
}

/** One try at two herds; nothing when they look too much alike. */
function getTriedHerds(random: Rng): HerdPair | null {
  const leftLook = getDrawnLook(HERD_MARGIN, 1 - HERD_MARGIN, random);
  const rightLook = getDrawnLook(HERD_MARGIN, 1 - HERD_MARGIN, random);
  if (getEuclideanDistance(leftLook, rightLook) < MIN_HERD_DISTANCE) return null;
  const left: Critter = { look: leftLook, kind: "left" };
  const right: Critter = { look: rightLook, kind: "right" };
  return { left, right };
}

/** One try at a stray; nothing when it looks too much like one of the herds. */
function getTriedStray(herds: HerdPair, random: Rng): Critter | null {
  const look = getDrawnLook(0, 1, random);
  if (getEuclideanDistance(look, herds.left.look) < MIN_STRAY_DISTANCE) return null;
  if (getEuclideanDistance(look, herds.right.look) < MIN_STRAY_DISTANCE) return null;
  return { look, kind: "stray" };
}

function getStrayCritter(herds: HerdPair, random: Rng): Critter {
  const stray = getRetriedResult(MAX_DRAWS, () => getTriedStray(herds, random));
  if (stray === null) throw new RangeError("could not draw a stray that looks different enough");
  return stray;
}

/** A feature at most `spread` away from the herd's, kept between 0 and 1. */
function getDriftedFeature(feature: number, spread: number, random: Rng): number {
  const drifted = getRandomNumber(feature - spread, feature + spread, random);
  const raised = Math.max(drifted, 0);
  return Math.min(raised, 1);
}

/** A critter that looks nearly like its herd. */
function getHerdCritter(herd: Critter, spread: number, random: Rng): Critter {
  const look = herd.look.map((feature) => getDriftedFeature(feature, spread, random));
  return { ...herd, look };
}

/** The next critter to sort: a stray with the stray chance, else one of either herd. */
function getNextCritter(herds: HerdPair, options: Options, random: Rng): Critter {
  if (getRandomBoolean(options.strayChance, random)) return getStrayCritter(herds, random);
  const herd = getRandomBoolean(RIGHT_HERD_CHANCE, random) ? herds.right : herds.left;
  return getHerdCritter(herd, options.spread, random);
}

/** The first round, with both pens empty. */
function startRound(herds: HerdPair, critter: Critter, options: Options): GameState {
  const game: GameState = {
    options,
    herds,
    pens: [],
    critter,
    round: 1,
    playerScore: 0,
    shepherdScore: 0,
    shepherdChoice: null,
    status: "playing",
  };
  return game;
}

function fillPens(state: GameState, random: Rng): GameState {
  let game = state;
  for (let place = 0; place < game.options.penSize; place++) {
    game = {
      ...game,
      pens: [...game.pens, getHerdCritter(game.herds.left, game.options.spread, random)],
    };
    game = {
      ...game,
      pens: [...game.pens, getHerdCritter(game.herds.right, game.options.spread, random)],
    };
  }
  return game;
}

/**
 * Two herds with looks of their own, `pen size` critters of each in its pen, and the first
 * critter to sort.
 */
export function newGame(options: Options, random: Rng): GameState {
  if (options.rounds < MIN_ROUNDS || options.rounds > MAX_ROUNDS) {
    throw new RangeError(`rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}`);
  }
  if (options.penSize < MIN_PEN_SIZE || options.penSize > MAX_PEN_SIZE) {
    throw new RangeError(`pen size must be between ${MIN_PEN_SIZE} and ${MAX_PEN_SIZE}`);
  }
  if (options.strayChance < 0 || options.strayChance > 1) {
    throw new RangeError("stray chance must be between 0 and 1");
  }
  if (options.spread < 0 || options.spread > MAX_SPREAD) {
    throw new RangeError(`spread must be between 0 and ${MAX_SPREAD}`);
  }
  const herds = getRetriedResult(MAX_DRAWS, () => getTriedHerds(random));
  if (herds === null) throw new RangeError("could not draw two herds that look different enough");
  const critter = getNextCritter(herds, options, random);
  let game = startRound(herds, critter, options);
  game = fillPens(game, random);
  return game;
}

/** The critters of one herd among some. */
export function getHerd(critters: Critter[], pen: Kind): Critter[] {
  return critters.filter((penned) => penned.kind === pen);
}

/** How many critters are in one of the pens. */
export function getPenCount(state: GameState, pen: Kind): number {
  return getHerd(state.pens, pen).length;
}

function getMeanFeature(herd: Critter[], feature: number): number {
  const values = herd.map((penned) => getRequiredItem(penned.look, feature));
  return getMean(values);
}

/** A critter that looks like the mean of the pen's critters. */
function getMeanCritter(pens: Critter[], pen: Kind): Critter {
  const herd = getHerd(pens, pen);
  const look = getCountedItems(FEATURE_COUNT, (feature) => getMeanFeature(herd, feature));
  return { look, kind: pen };
}

/**
 * A game with the given penned critters and critter to sort; each herd looks like the mean of
 * its pen.
 */
export function fromPens(pens: Critter[], critter: Critter, options: Options): GameState {
  if (!pens.some((penned) => penned.kind === "left")) {
    throw new RangeError("both pens need at least one critter");
  }
  if (!pens.some((penned) => penned.kind === "right")) {
    throw new RangeError("both pens need at least one critter");
  }
  const left = getMeanCritter(pens, "left");
  const right = getMeanCritter(pens, "right");
  const herds = { left, right };
  let game = startRound(herds, critter, options);
  game = { ...game, pens };
  return game;
}

/** How each penned critter looks. */
function getLooks(state: GameState): number[][] {
  return state.pens.map((penned) => penned.look);
}

/**
 * What the shepherd says the waiting critter is, told how unusual it looks: a stray from
 * `stray score` on, else the pen whose critters it looks like.
 */
function getShepherdGuess(state: GameState, anomalyScore: number, random: Rng): Kind {
  if (anomalyScore >= STRAY_SCORE) return "stray";
  const kinds = state.pens.map((penned) => penned.kind);
  return getRandomForestPrediction(
    getRandomForest(
      { samples: getLooks(state), labels: kinds },
      { treeCount: SHEPHERD_TREE_COUNT },
      random,
    ),
    state.critter.look,
  );
}

/** A point for each right answer. */
function scoreAnswers(state: GameState, choice: Kind, guess: Kind): GameState {
  let game = state;
  if (choice === game.critter.kind) game = { ...game, playerScore: game.playerScore + 1 };
  if (guess === game.critter.kind) game = { ...game, shepherdScore: game.shepherdScore + 1 };
  return game;
}

/** A critter of a herd joins its pen; a stray does not. */
function penCritter(state: GameState): SortResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.critter.kind === "stray") return { state: game, events };
  game = { ...game, pens: [...game.pens, game.critter] };
  events.push({ type: "penned", pen: game.critter.kind });
  return { state: game, events };
}

/** Who has more right answers. */
function getFinalStatus(state: GameState): GameStatus {
  if (state.playerScore > state.shepherdScore) return "won";
  if (state.playerScore < state.shepherdScore) return "lost";
  return "tied";
}

/**
 * Sorts the waiting critter as `choice`, asks the shepherd for its guess, scores both, then
 * brings the next critter or ends the game. Does nothing once the game is over.
 */
export function sort(state: GameState, choice: Kind, random: Rng): SortResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.status !== "playing") return { state: game, events };
  const seen = [game.critter.look, ...getLooks(game)];
  const anomalyScore = getAnomalyScore(
    getIsolationForest(seen, { treeCount: ISOLATION_TREE_COUNT }, random),
    game.critter.look,
  );
  const guess = getShepherdGuess(game, anomalyScore, random);
  game = { ...game, shepherdChoice: guess };
  events.push({
    type: "sorted",
    choice,
    shepherdChoice: guess,
    kind: game.critter.kind,
    anomalyScore,
  });
  game = scoreAnswers(game, choice, guess);
  const penCritterResult = penCritter(game);
  game = penCritterResult.state;
  events.push(...penCritterResult.events);
  if (game.round >= game.options.rounds) {
    game = { ...game, status: getFinalStatus(game) };
    events.push({ type: "over", status: game.status });
  } else {
    game = {
      ...game,
      critter: getNextCritter(game.herds, game.options, random),
      round: game.round + 1,
    };
  }
  return { state: game, events };
}
