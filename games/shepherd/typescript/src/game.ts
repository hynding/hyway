import { herdLooks, nextCritter, penLooks, startingPens } from "./critters.ts";
import { resolveOptions } from "./options.ts";
import { shepherdGuess } from "./shepherd.ts";
import type {
  Critter,
  GameEvent,
  GameState,
  GameStatus,
  Kind,
  Options,
  Rng,
  SortResult,
} from "./types.ts";

/**
 * Two herds with looks of their own, `penSize` critters of each in its pen, and the first critter
 * to sort. Throws a RangeError on invalid options.
 */
export function newGame(options: Options = {}, random: Rng = Math.random): GameState {
  const resolved = resolveOptions(options);
  const herds = herdLooks(random);
  const pens = startingPens(herds, resolved, random);
  return playingState(
    { options: resolved, herds, pens },
    nextCritter({ herds, options: resolved }, random),
  );
}

/**
 * A game at round 1 with the given penned critters and critter to sort; each herd's look is the
 * mean of its pen. Throws a RangeError on invalid options or when a pen is empty.
 */
export function fromPens(
  pens: readonly Critter[],
  critter: Critter,
  options: Options = {},
): GameState {
  const resolved = resolveOptions(options);
  if (
    !pens.some((penned) => penned.kind === "left") ||
    !pens.some((penned) => penned.kind === "right")
  ) {
    throw new RangeError("both pens need at least one critter");
  }
  return playingState({ options: resolved, herds: penLooks(pens), pens }, critter);
}

function playingState(
  setup: Pick<GameState, "options" | "herds" | "pens">,
  critter: Critter,
): GameState {
  return { ...setup, critter, round: 1, playerScore: 0, shepherdScore: 0, status: "playing" };
}

/** Who has more right answers once the last round is sorted. */
function finalStatus(playerScore: number, shepherdScore: number): GameStatus {
  if (playerScore > shepherdScore) return "won";
  if (playerScore < shepherdScore) return "lost";
  return "tied";
}

/**
 * Sorts the waiting critter as `choice`, asks the shepherd for its guess, scores both, pens the
 * critter if it belongs to a herd, then brings the next critter or ends the game. Does nothing once
 * the game is over.
 */
export function sort(state: GameState, choice: Kind, random: Rng = Math.random): SortResult {
  if (state.status !== "playing") return { state, events: [] };
  const { critter } = state;
  const guess = shepherdGuess(state.pens, critter.features, random);
  const events: GameEvent[] = [
    {
      type: "sorted",
      choice,
      shepherdChoice: guess.choice,
      kind: critter.kind,
      anomalyScore: guess.anomalyScore,
    },
  ];
  const pens = critter.kind === "stray" ? state.pens : [...state.pens, critter];
  if (critter.kind !== "stray") events.push({ type: "penned", pen: critter.kind });
  const scored: GameState = {
    ...state,
    pens,
    playerScore: state.playerScore + (choice === critter.kind ? 1 : 0),
    shepherdScore: state.shepherdScore + (guess.choice === critter.kind ? 1 : 0),
  };
  if (state.round >= state.options.rounds) {
    const status = finalStatus(scored.playerScore, scored.shepherdScore);
    events.push({ type: "over", status });
    return { state: { ...scored, status }, events };
  }
  return {
    state: { ...scored, critter: nextCritter(scored, random), round: state.round + 1 },
    events,
  };
}
