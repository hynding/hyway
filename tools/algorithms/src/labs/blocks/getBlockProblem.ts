import type { PlanningProblem } from "hyway/core";
import type { BlockMove } from "./BlockMove.ts";
import { TABLE } from "./TABLE.ts";

const getOn = (block: string, place: string): string => `${block} is on ${place}`;
const getClear = (block: string): string => `${block} is clear`;

/** What holds of towers: what each block is on, and which blocks have nothing on them. */
const getTowerFacts = (towers: readonly string[]): string[] =>
  towers.flatMap((tower) => {
    const blocks = Array.from(tower);
    const places = blocks.map((block, height) => getOn(block, blocks[height - 1] ?? TABLE));
    return [...places, ...blocks.slice(-1).map(getClear)];
  });

/** Every move there is: a clear block from where it is onto another clear one, or onto the table. */
const getMoves = (blocks: readonly string[]): BlockMove[] => {
  const places = [...blocks, TABLE];
  return blocks.flatMap((block) =>
    places.flatMap((from) =>
      places
        .filter((to) => from !== to && from !== block && to !== block)
        .map((to): BlockMove => {
          const toClear = to === TABLE ? [] : [getClear(to)];
          const fromClear = from === TABLE ? [] : [getClear(from)];
          return {
            block,
            to,
            conditions: [getClear(block), getOn(block, from), ...toClear],
            additions: [getOn(block, to), ...fromClear],
            removals: [getOn(block, from), ...toClear],
          };
        }),
    ),
  );
};

/** The moves that turn towers into others, as a planning problem. */
export const getBlockProblem = (
  start: readonly string[],
  goal: readonly string[],
): PlanningProblem<string> & { readonly actions: readonly BlockMove[] } => ({
  start: getTowerFacts(start),
  goal: getTowerFacts(goal),
  actions: getMoves(Array.from(start.join("")).sort()),
});
