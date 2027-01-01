import type { Arrival } from "./Arrival.js";
import type { FoundPath } from "./FoundPath.js";

/** The way that led to an arrival. */
export const getFoundPath = (arrival: Arrival): FoundPath => {
  const nodes: number[] = [];
  for (let place: Arrival | null = arrival; place !== null; place = place.previous) {
    nodes.push(place.node);
  }
  return { nodes: nodes.reverse(), cost: arrival.cost };
};
