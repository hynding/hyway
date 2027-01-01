import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRandomItem } from "../../data-structures/arrays/getRandomItem.js";
import type { AdversarialRules } from "./AdversarialRules.js";
import type { MonteCarloOptions } from "./MonteCarloOptions.js";
import type { RatedMove } from "./RatedMove.js";

const DEFAULT_OPTIONS: Required<MonteCarloOptions> = {
  playoutCount: 1000,
  maxPlayoutMoves: 1000,
  explorationWeight: Math.SQRT2,
};

/** A state in the tree, with the moves that led to others and those not tried yet. */
interface Branch<State, Move> {
  readonly state: State;
  readonly move: Move | null;
  readonly parent: Branch<State, Move> | null;
  readonly isMaximizing: boolean;
  readonly moves: readonly Move[];
  readonly children: Branch<State, Move>[];
  playoutCount: number;
  /** The scores of the games played out below it, added up. */
  scoreSum: number;
}

type Rules<State, Move> = AdversarialRules<State, Move>;

const createBranch = <State, Move>(
  rules: Rules<State, Move>,
  state: State,
  origin: { move: Move; parent: Branch<State, Move> } | null,
): Branch<State, Move> => ({
  state,
  move: origin?.move ?? null,
  parent: origin?.parent ?? null,
  isMaximizing: rules.isMaximizing(state),
  moves: rules.getMoves(state),
  children: [],
  playoutCount: 0,
  scoreSum: 0,
});

/** The child worth playing out next: good so far for the player to move, or tried less than others. */
const getPromisingChild = <State, Move>(
  { children, isMaximizing, playoutCount }: Branch<State, Move>,
  explorationWeight: number,
): Branch<State, Move> | null => {
  let best: Branch<State, Move> | null = null;
  let bestPromise = -Infinity;
  for (const child of children) {
    const mean = child.scoreSum / child.playoutCount;
    const unsureness = Math.sqrt(Math.log(playoutCount) / child.playoutCount);
    const promise = (isMaximizing ? mean : -mean) + explorationWeight * unsureness;
    if (promise > bestPromise) {
      best = child;
      bestPromise = promise;
    }
  }
  return best;
};

/** Follows the promising children down to a branch with an untried move, and tries it. */
const getGrownBranch = <State, Move>(
  rules: Rules<State, Move>,
  root: Branch<State, Move>,
  explorationWeight: number,
): Branch<State, Move> => {
  let branch = root;
  for (;;) {
    const untried = branch.moves[branch.children.length];
    if (untried !== undefined) {
      const state = rules.getNextState(branch.state, untried);
      const child = createBranch(rules, state, { move: untried, parent: branch });
      branch.children.push(child);
      return child;
    }
    const next = getPromisingChild(branch, explorationWeight);
    if (next === null) return branch;
    branch = next;
  }
};

/** The score a game ends with when both players move at random. */
const getPlayoutScore = <State, Move>(
  rules: Rules<State, Move>,
  { state, moves }: Branch<State, Move>,
  { maxMoves, random }: { maxMoves: number; random: () => number },
): number => {
  let current = state;
  let choices = moves;
  for (let made = 0; made < maxMoves; made++) {
    const move = getRandomItem(choices, random);
    if (move === null) break;
    current = rules.getNextState(current, move);
    choices = rules.getMoves(current);
  }
  return rules.getScore(current);
};

/** The child most games were played out below, the first of equals. */
const getMostPlayedChild = <State, Move>({
  children,
}: Branch<State, Move>): Branch<State, Move> | null =>
  children.reduce<Branch<State, Move> | null>(
    (best, child) => (best !== null && best.playoutCount >= child.playoutCount ? best : child),
    null,
  );

/**
 * Monte Carlo tree search (UCT): plays games out at random and spends more of them on the moves that
 * turn out well, then gives the move it tried most. The rules need to score only games that are
 * over, best from -1 to 1. The score is the mean of the games played out after the move.
 */
export const getMonteCarloMove = <State, Move>(
  state: State,
  { options = {}, rules }: { rules: Rules<State, Move>; options?: MonteCarloOptions },
  random: () => number = Math.random,
): RatedMove<Move> => {
  const { playoutCount, maxPlayoutMoves, explorationWeight } = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(playoutCount, 1, "playout count");
  assertWholeNumber(maxPlayoutMoves, 1, "max playout moves");
  const root = createBranch(rules, state, null);
  if (root.moves.length === 0) {
    return { move: null, score: rules.getScore(state), visitCount: 1 };
  }
  for (let played = 0; played < playoutCount; played++) {
    const grown = getGrownBranch(rules, root, explorationWeight);
    const score = getPlayoutScore(rules, grown, { maxMoves: maxPlayoutMoves, random });
    for (let branch: Branch<State, Move> | null = grown; branch !== null; branch = branch.parent) {
      branch.playoutCount += 1;
      branch.scoreSum += score;
    }
  }
  const best = getMostPlayedChild(root) ?? root;
  return {
    move: best.move,
    score: best.scoreSum / best.playoutCount,
    visitCount: playoutCount,
  };
};
