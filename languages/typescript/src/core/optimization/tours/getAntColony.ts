import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getWeightedIndex } from "../../data-structures/arrays/getWeightedIndex.js";
import type { RatedState } from "../RatedState.js";
import type { AntColony } from "./AntColony.js";
import type { AntColonyOptions } from "./AntColonyOptions.js";
import { getNearestNeighbourTour } from "./getNearestNeighbourTour.js";
import { getTourLength } from "./getTourLength.js";

const DEFAULT_ROUND_COUNT = 100;
const DEFAULT_EVAPORATION = 0.5;
const DEFAULT_TRAIL_WEIGHT = 1;
const DEFAULT_NEARNESS_WEIGHT = 3;
/** Places closer than this count as this far apart, so that nearness stays a number. */
const LEAST_DISTANCE = 1e-9;

type Matrix = readonly (readonly number[])[];
type Tour = RatedState<readonly number[]>;

const getSettings = (options: AntColonyOptions, placeCount: number): Required<AntColonyOptions> => {
  const settings = {
    antCount: options.antCount ?? placeCount,
    roundCount: options.roundCount ?? DEFAULT_ROUND_COUNT,
    evaporation: options.evaporation ?? DEFAULT_EVAPORATION,
    trailWeight: options.trailWeight ?? DEFAULT_TRAIL_WEIGHT,
    nearnessWeight: options.nearnessWeight ?? DEFAULT_NEARNESS_WEIGHT,
  };
  assertWholeNumber(settings.antCount, 1, "ant count");
  assertWholeNumber(settings.roundCount, 0, "round count");
  assertBetween(settings.evaporation, [0, 1], "evaporation");
  return settings;
};

/** The tour one ant makes, by chance on to places that the pulls favour. */
const getAntTour = (pulls: Matrix, start: number, random: () => number): number[] => {
  const tour = [start];
  const isVisited = pulls.map((_, place) => place === start);
  let place = start;
  while (tour.length < pulls.length) {
    const row = getRequiredItem(pulls, place);
    const open = row.map((pull, next) => (isVisited[next] === true ? 0 : pull));
    // Pulls can shrink to nothing; the ant then goes on to the first place left.
    place = getWeightedIndex(open, random) ?? isVisited.indexOf(false);
    isVisited[place] = true;
    tour.push(place);
  }
  return tour;
};

/** The trails after some of each has faded and each ant has marked its tour, short tours the most. */
const getMarkedTrails = (trails: Matrix, tours: readonly Tour[], evaporation: number): Matrix => {
  const marked = trails.map((row) => row.map((trail) => trail * (1 - evaporation)));
  for (const { state, cost } of tours) {
    const mark = 1 / Math.max(cost, LEAST_DISTANCE);
    state.forEach((place, index) => {
      const next = getRequiredItem(state, (index + 1) % state.length);
      for (const [from, to] of [
        [place, next],
        [next, place],
      ] as const) {
        const row = getRequiredItem(marked, from);
        row[to] = getRequiredItem(row, to) + mark;
      }
    });
  }
  return marked;
};

/**
 * Ant colony optimization for the shortest round trip. Each round sends ants out from one place after
 * another; they favour near places and strong trails, and leave a stronger trail the shorter their
 * tour was. `distances` has a row per place, and is the same both ways.
 */
export const getAntColony = (
  distances: Matrix,
  options: AntColonyOptions = {},
  random: () => number = Math.random,
): AntColony => {
  assertWholeNumber(distances.length, 1, "place count");
  const { antCount, roundCount, ...settings } = getSettings(options, distances.length);
  const nearness = distances.map((row) =>
    row.map((distance) => (1 / Math.max(distance, LEAST_DISTANCE)) ** settings.nearnessWeight),
  );
  const greedy = getNearestNeighbourTour(distances, 0);
  let best: Tour = { state: greedy, cost: getTourLength(distances, greedy) };
  const firstTrail = antCount / Math.max(best.cost, LEAST_DISTANCE);
  let trails: Matrix = distances.map((row) => row.map(() => firstTrail));
  for (let round = 0; round < roundCount; round++) {
    const pulls = trails.map((row, place) =>
      row.map(
        (trail, next) =>
          trail ** settings.trailWeight * getRequiredItem(getRequiredItem(nearness, place), next),
      ),
    );
    const tours = Array.from({ length: antCount }, (_, ant): Tour => {
      const state = getAntTour(pulls, ant % distances.length, random);
      return { state, cost: getTourLength(distances, state) };
    });
    for (const tour of tours) if (tour.cost < best.cost) best = tour;
    trails = getMarkedTrails(trails, tours, settings.evaporation);
  }
  return { best, trails };
};
