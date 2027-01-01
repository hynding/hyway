import type { LabSetting } from "../../lab/LabSetting.ts";

/** Blocks to rearrange: towers, each from the bottom up. */
interface BlockPuzzle {
  readonly label: string;
  readonly start: readonly string[];
  readonly goal: readonly string[];
}

export const PUZZLES: Readonly<Record<string, BlockPuzzle>> = {
  two: { label: "Two towers at once", start: ["AB", "CD"], goal: ["BA", "DC"] },
  turned: { label: "A tower upside down", start: ["ABCD"], goal: ["DCBA"] },
  below: { label: "What is on top goes below", start: ["AC", "B"], goal: ["CBA"] },
  shared: { label: "Two towers into one", start: ["AB", "CDE"], goal: ["EADBC"] },
};

export const SCENE = { width: 720, height: 340 };
export const BLOCK = 46;
export const FLOOR = 300;
export const NAME_HEIGHT = 24;
/** Where the towers begin, as they are and as they should be, and how far apart they are. */
export const STANDS = { now: 30, goal: 420, pitch: 58 };

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "choice",
    id: "puzzle",
    label: "Blocks",
    start: "shared",
    choices: Object.entries(PUZZLES).map(([id, { label }]) => [id, label]),
  },
];
