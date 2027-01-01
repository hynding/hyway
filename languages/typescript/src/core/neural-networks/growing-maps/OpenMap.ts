import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { GridPoint } from "../../data-structures/grids/GridPoint.js";
import { getSteppedPoint } from "../../data-structures/grids/getSteppedPoint.js";
import type { Direction } from "../../math/geometry/Direction.js";
import { DIRECTION_OPPOSITES } from "../../math/geometry/DIRECTION_OPPOSITES.js";
import { DIRECTIONS } from "../../math/geometry/DIRECTIONS.js";
import { getNearestIndex } from "../../math/geometry/getNearestIndex.js";
import { getPointBetween } from "../../math/geometry/getPointBetween.js";
import { getSquaredDistance } from "../../math/geometry/getSquaredDistance.js";
import type { MapNode } from "./MapNode.js";

/** How much of a move the neighbours of the nearest node make. */
const NEIGHBOUR_SHARE = 0.5;

const getKey = ({ x, y }: GridPoint): string => `${x},${y}`;

/** A map that is still learning. */
export class OpenMap {
  private readonly places: GridPoint[] = [];
  private readonly weights: (readonly number[])[] = [];
  private readonly indices = new Map<string, number>();
  /** For each node, how far off it was for the samples nearest to it, all together. */
  private errors: number[] = [];

  get nodes(): MapNode[] {
    return this.places.map((place, index) => ({
      place,
      weights: getRequiredItem(this.weights, index),
    }));
  }

  add(place: GridPoint, weights: readonly number[]): void {
    this.indices.set(getKey(place), this.places.length);
    this.places.push(place);
    this.weights.push(weights);
    this.errors.push(0);
  }

  forgetErrors(): void {
    this.errors = this.errors.map(() => 0);
  }

  /** Moves the node nearest to a sample towards it, and its neighbours half as far; gives the node. */
  learn(sample: readonly number[], share: number): number {
    const nearest = getNearestIndex(this.weights, sample) ?? 0;
    const distance = getSquaredDistance(getRequiredItem(this.weights, nearest), sample);
    this.errors[nearest] = getRequiredItem(this.errors, nearest) + distance;
    this.move(nearest, sample, share);
    for (const direction of DIRECTIONS) {
      const neighbour = this.getNeighbour(nearest, direction);
      if (neighbour !== undefined) this.move(neighbour, sample, share * NEIGHBOUR_SHARE);
    }
    return nearest;
  }

  /**
   * When a node is off by more than `threshold`: grows new nodes on all free places around it, or,
   * when there are none, hands half of its error on to its neighbours.
   */
  grow(index: number, threshold: number): void {
    const error = getRequiredItem(this.errors, index);
    if (error <= threshold) return;
    const isFree = (direction: Direction): boolean =>
      this.getNeighbour(index, direction) === undefined;
    const free = DIRECTIONS.filter(isFree);
    for (const direction of free) {
      const place = getSteppedPoint(getRequiredItem(this.places, index), direction);
      this.add(place, this.getNewWeights(index, direction));
    }
    this.errors[index] = free.length > 0 ? 0 : error / 2;
    if (free.length > 0) return;
    for (const direction of DIRECTIONS) {
      const neighbour = this.getNeighbour(index, direction) ?? index;
      const handed = error / 2 / DIRECTIONS.length;
      this.errors[neighbour] = getRequiredItem(this.errors, neighbour) + handed;
    }
  }

  private move(index: number, sample: readonly number[], share: number): void {
    this.weights[index] = getPointBetween(getRequiredItem(this.weights, index), sample, share);
  }

  private getNeighbour(index: number, direction: Direction): number | undefined {
    const place = getSteppedPoint(getRequiredItem(this.places, index), direction);
    return this.indices.get(getKey(place));
  }

  /** Goes on from a node as the map went there: from its neighbour on the other side, or any other. */
  private getNewWeights(index: number, direction: Direction): number[] {
    const weights = getRequiredItem(this.weights, index);
    const neighbours = [DIRECTION_OPPOSITES[direction], ...DIRECTIONS]
      .map((side) => this.getNeighbour(index, side))
      .filter((neighbour) => neighbour !== undefined);
    const before = getRequiredItem(this.weights, getRequiredItem(neighbours, 0));
    return getPointBetween(before, weights, 2);
  }
}
