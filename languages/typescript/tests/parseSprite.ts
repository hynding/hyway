import type { BoardSprite } from "@/web/boards/BoardSprite";
import type { SpriteMotion } from "@/web/boards/SpriteMotion";
import { parsePoints } from "./parsePoints";
import { getPresent, type LibraryWorld } from "./world";

/** What a picture does on the board, by the words of the `motion` column. */
const CHANGES: Readonly<Record<string, Partial<BoardSprite>>> = {
  "pops in": { isPoppingIn: true },
  "drops in": { isDroppingIn: true },
  "fades out": { isFadingOut: true },
  shakes: { isShaking: true },
  glows: { isGlowing: true },
};

/** What a picture does by itself, by the words of the `does` column. */
const MOTIONS: Readonly<Record<string, Exclude<SpriteMotion["kind"], "falling">>> = {
  slides: "sliding",
  nudges: "nudging",
  bursts: "bursting",
  "blows up": "blowingUp",
  freezes: "freezing",
  "floats up": "floatingUp",
  ripples: "rippling",
  "fades in": "fadingIn",
  breathes: "breathing",
};

/** `slides to 2,1`, `falls from 1,-1` or `bursts`, any of which may wait: `bursts after 90 ms`. */
const MOTION = /^(.+?)(?: (?:to|from) (\S+))?(?: after (\d+) ms)?$/;

/** What the motion of a picture that comes for one moment goes on with: `bursts, once`. */
const ONCE = ", once";

/**
 * Reads `2x3`, or `2` for a picture as high as wide, its size in cells, which may go on with
 * `centred`, `standing` or, for the middle of its cell, `inside`.
 */
const parseSize = (text: string): Partial<BoardSprite> => {
  const [measures = "", place] = text.split(" ");
  const [width = 1, height] = measures.split("x").map(Number);
  return {
    size: height === undefined ? width : { width, height },
    isCentred: place === "centred",
    isStanding: place === "standing",
    isInCell: place === "inside",
  };
};

/** Reads `1 of 3`, which part of a picture shows, the first being 0. */
const parseFrame = (text: string): Partial<BoardSprite> => {
  const [index = 0, count = 1] = text.split(" of ").map(Number);
  return { frame: { index, count } };
};

/** Reads `hue=120 mark=!`, what fills a picture's blanks. */
const parseBlanks = (text: string): Partial<BoardSprite> => {
  const blanks = text.split(" ").map((blank): [string, string] => {
    const [name = "", value = ""] = blank.split("=");
    return [name, value];
  });
  return { blanks: Object.fromEntries(blanks) };
};

const parseMotion = (text: string): SpriteMotion => {
  const [, word = "", place = "", wait] = MOTION.exec(text) ?? [];
  const after = wait === undefined ? {} : { after: Number(wait) };
  const [point] = parsePoints(place);
  if (word === "falls") return { kind: "falling", from: getPresent(point, "the start"), ...after };
  const kind = getPresent(MOTIONS[word], `the motion "${word}"`);
  if (kind !== "sliding" && kind !== "nudging") return { kind, ...after };
  return { kind, to: getPresent(point, "the end"), ...after };
};

/** What a row's cells say of a sprite, by their columns; a cell left empty says nothing. */
const COLUMNS: Readonly<
  Record<string, (cell: string, world: LibraryWorld) => Partial<BoardSprite>>
> = {
  turn: (cell) => ({ turn: Number(cell) }),
  id: (cell) => ({ id: cell }),
  name: (cell) => ({ name: cell }),
  pressed: (cell, world) => ({ press: () => world.heard.push(cell) }),
  swiped: (cell, world) => ({
    swipe: (direction) => {
      world.heard.push(`${cell} ${direction}`);
    },
  }),
  size: parseSize,
  frame: parseFrame,
  scrolled: (cell) => ({ scrolledBy: Number(cell) }),
  opacity: (cell) => ({ opacity: Number(cell) }),
  blanks: parseBlanks,
  motion: (cell) => CHANGES[cell] ?? {},
  // A motion that is not asked for stands before the one that is, as a page writes them.
  does: (cell) => ({
    motions: [false, parseMotion(cell.replace(ONCE, "")), { kind: "breathing" }],
    isOnce: cell.endsWith(ONCE),
  }),
};

/** Reads a row of a table of pictures. */
export const parseSprite = (world: LibraryWorld, row: Record<string, string>): BoardSprite => {
  const { at = "", picture = "", ...cells } = row;
  const said = Object.entries(cells)
    .filter(([, cell]) => cell !== "")
    .map(([column, cell]) => COLUMNS[column]?.(cell, world));
  const place = { url: picture, at: getPresent(parsePoints(at)[0], "the point") };
  return Object.assign(place, ...said) as BoardSprite;
};
