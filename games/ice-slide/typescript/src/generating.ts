import { getRandomInteger, getRandomItem, getRequiredItem } from "hyway/core";
import { cellAt, cellIndex, slidePath } from "./board.ts";
import { DIRECTIONS, GENERATION_ATTEMPTS, SLIDES_PER_GEM } from "./constants.ts";
import type { GridPoint, Level, Options, Rng } from "./types.ts";

/** Takes `count` different items from `candidates` at random, in the order they were taken. */
function pickCells(candidates: readonly number[], count: number, random: Rng): number[] {
  const left = [...candidates];
  const picked: number[] = [];
  for (let taken = 0; taken < count; taken++) {
    picked.push(...left.splice(getRandomInteger(0, left.length - 1, random), 1));
  }
  return picked;
}

/**
 * Slides the piece at random from the level's start and lists the cells it passed, each once and
 * without the start, in the order it first reached them. Stops early if the piece is boxed in.
 */
function walkedCells(level: Level, slides: number, random: Rng): number[] {
  const start = cellIndex(level.start, level.width);
  const walked: number[] = [];
  let piece = level.start;
  for (let slide = 0; slide < slides; slide++) {
    const paths = DIRECTIONS.map((direction) => slidePath(level, piece, direction));
    const path = getRandomItem(
      paths.filter((cells) => cells.length > 0),
      random,
    );
    if (path === null) break;
    const indices = path.map((point) => cellIndex(point, level.width));
    walked.push(...indices.filter((index) => index !== start && !walked.includes(index)));
    piece = getRequiredItem(path, path.length - 1);
  }
  return walked;
}

/** One try at a level; null when the random slides passed fewer cells than there are gems. */
function tryLevel(options: Required<Options>, random: Rng): Level | null {
  const { width, height } = options;
  const allCells = Array.from({ length: width * height }, (_, index) => index);
  const placed = pickCells(allCells, options.rocks + 1, random);
  const toPoint = (index: number): GridPoint => cellAt(index, width);
  const start = toPoint(getRequiredItem(placed, options.rocks));
  const rocks = placed.slice(0, options.rocks).map(toPoint);
  const walked = walkedCells(
    { width, height, rocks, gems: [], start },
    options.gems * SLIDES_PER_GEM,
    random,
  );
  if (walked.length < options.gems) return null;
  const gems = pickCells(walked, options.gems, random).map(toPoint);
  return { width, height, rocks, gems, start };
}

/**
 * A level that can always be solved: the gems lie where a run of random slides from the start
 * passed, so replaying those slides collects them all. Throws a RangeError if no try succeeds.
 */
export function generateLevel(options: Required<Options>, random: Rng): Level {
  for (let attempt = 0; attempt < GENERATION_ATTEMPTS; attempt++) {
    const level = tryLevel(options, random);
    if (level !== null) return level;
  }
  throw new RangeError("could not generate a level with these options");
}
