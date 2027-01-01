import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getRandomNumber } from "../../math/random/getRandomNumber.js";
import type { RatedState } from "../RatedState.js";
import type { Particle } from "./Particle.js";
import type { Swarm } from "./Swarm.js";
import type { SwarmOptions } from "./SwarmOptions.js";
import type { SwarmProblem } from "./SwarmProblem.js";

const DEFAULT_OPTIONS: Required<SwarmOptions> = {
  particleCount: 30,
  iterationCount: 100,
  inertia: 0.7,
  ownPull: 1.5,
  swarmPull: 1.5,
};

type RatedPoint = RatedState<readonly number[]>;

const getCheaper = (rated: RatedPoint, other: RatedPoint): RatedPoint =>
  other.cost < rated.cost ? other : rated;

const assertBounds = ({ lows, highs }: SwarmProblem): void => {
  if (lows.length !== highs.length) {
    throw new RangeError("lows and highs must have the same length");
  }
  if (lows.some((low, index) => low > getRequiredItem(highs, index))) {
    throw new RangeError("every low must be at most its high");
  }
};

/** A resting particle at a random point within the bounds. */
const getNewParticle = ({ lows, highs, getCost }: SwarmProblem, random: () => number): Particle => {
  const point = lows.map((low, index) =>
    getRandomNumber(low, getRequiredItem(highs, index), random),
  );
  return { point, velocity: point.map(() => 0), best: { state: point, cost: getCost(point) } };
};

/** The particle's next velocity: some of its last one, and random shares of both pulls. */
const getNextVelocity = (
  { point, velocity, best }: Particle,
  swarmBest: readonly number[],
  { inertia, ownPull, swarmPull, random }: Required<SwarmOptions> & { random: () => number },
): number[] =>
  point.map((value, index) => {
    const own = ownPull * random() * (getRequiredItem(best.state, index) - value);
    const shared = swarmPull * random() * (getRequiredItem(swarmBest, index) - value);
    return inertia * getRequiredItem(velocity, index) + own + shared;
  });

/** The particle moved by `velocity`, and stopped along every coordinate that would leave the bounds. */
const getMovedParticle = (
  { lows, highs, getCost }: SwarmProblem,
  { point, best }: Particle,
  velocity: readonly number[],
): Particle => {
  const target = point.map((value, index) => value + getRequiredItem(velocity, index));
  const state = target.map((value, index) =>
    Math.min(Math.max(value, getRequiredItem(lows, index)), getRequiredItem(highs, index)),
  );
  return {
    point: state,
    velocity: velocity.map((speed, index) => (state[index] === target[index] ? speed : 0)),
    best: getCheaper(best, { state, cost: getCost(state) }),
  };
};

/**
 * Particle swarm optimization: particles fly about, each drawn to the best point it has found and to
 * the best any has found, which a particle hears of as soon as it is found. Needs no slope.
 */
export const getSettledSwarm = (
  problem: SwarmProblem,
  options: SwarmOptions = {},
  random: () => number = Math.random,
): Swarm => {
  const settings = { ...DEFAULT_OPTIONS, ...options, random };
  assertWholeNumber(settings.particleCount, 1, "particle count");
  assertWholeNumber(settings.iterationCount, 0, "iteration count");
  assertBounds(problem);
  const particles = Array.from({ length: settings.particleCount }, () =>
    getNewParticle(problem, random),
  );
  let best = particles.map((particle) => particle.best).reduce(getCheaper);
  for (let iteration = 0; iteration < settings.iterationCount; iteration++) {
    for (const [index, particle] of particles.entries()) {
      const velocity = getNextVelocity(particle, best.state, settings);
      const moved = getMovedParticle(problem, particle, velocity);
      particles[index] = moved;
      best = getCheaper(best, moved.best);
    }
  }
  return { best, particles };
};
