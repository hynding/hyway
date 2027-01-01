import { getRequiredItem } from "hyway/core";
import type { Mark } from "../../lab/Mark.ts";
import { BAND_HEIGHT, CHANCE_HEIGHT, LEFT, NAME_RISE, PITCH, SIDES, TOPS } from "./constants.ts";

const DIE_NAMES = ["fair", "loaded"];
const FULL_CHANCE_STRENGTH = 0.5;

/** What there is to show of the rolls: which die each was made with, in truth and as it is told. */
interface DiceScene {
  readonly rolls: readonly number[];
  readonly dice: readonly number[];
  /** The die told for each roll, as far as any is. */
  readonly told: readonly number[];
  /** How likely the loaded die is at each roll, as far as it is known. */
  readonly chances: readonly number[];
}

const getName = (text: string, top: number): Mark => ({
  kind: "text",
  x: LEFT,
  y: top - NAME_RISE,
  text,
  tone: "muted",
  size: "small",
  anchor: "start",
});

/** A band that says for each roll which die it was made with. */
const getBand = (dice: readonly number[], top: number): Mark[] =>
  dice.map((die, roll) => ({
    kind: "cell",
    x: LEFT + roll * PITCH,
    y: top,
    width: PITCH,
    height: BAND_HEIGHT,
    tone: die === 0 ? "first" : "second",
    label: getRequiredItem(DIE_NAMES, die),
  }));

/** How likely the loaded die is at each roll, as bars. */
const getChanceMarks = (chances: readonly number[]): Mark[] => [
  getName("How likely the loaded die is", TOPS.chances - CHANCE_HEIGHT),
  ...chances.map((chance, roll): Mark => ({
    kind: "cell",
    x: LEFT + roll * PITCH,
    y: TOPS.chances - chance * CHANCE_HEIGHT,
    width: PITCH,
    height: chance * CHANCE_HEIGHT,
    tone: "second",
    strength: FULL_CHANCE_STRENGTH,
    label: chance.toFixed(2),
  })),
  {
    kind: "line",
    tone: "muted",
    points: [
      { x: LEFT, y: TOPS.chances },
      { x: LEFT + chances.length * PITCH, y: TOPS.chances },
    ],
  },
];

/** The rolls in a row, the dice below them, and how likely the loaded one is. */
export const getDiceMarks = ({ rolls, dice, told, chances }: DiceScene): Mark[] => [
  ...rolls.map((side, roll): Mark => ({
    kind: "text",
    x: LEFT + (roll + 1 / 2) * PITCH,
    y: TOPS.rolls,
    text: (side + 1).toString(),
    tone: side === SIDES - 1 ? "strong" : "muted",
  })),
  getName("The die it was: blue fair, orange loaded", TOPS.truth),
  ...getBand(dice, TOPS.truth),
  getName("The die it takes it to be", TOPS.guess),
  ...getBand(told, TOPS.guess),
  ...(chances.length === 0 ? [] : getChanceMarks(chances)),
];
