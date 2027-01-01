import { getParallelPlan, getRequiredItem } from "hyway/core";
import { createSequence } from "../../lab/createSequence.ts";
import { getNumberedTone } from "../../lab/getNumberedTone.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { BLOCK, FLOOR, NAME_HEIGHT, PUZZLES, SCENE, SETTINGS, STANDS } from "./constants.ts";
import { getBlockProblem } from "./getBlockProblem.ts";
import { getMovedTowers } from "./getMovedTowers.ts";

const GAP = 2;
const BLOCK_STRENGTH = 0.75;
const FIRST_LETTER = "A".charCodeAt(0);

const getTowerMarks = (towers: readonly string[], left: number): Mark[] =>
  towers.flatMap((tower, place) =>
    Array.from(tower).flatMap((block, height): Mark[] => {
      const x = left + place * STANDS.pitch;
      const y = FLOOR - (height + 1) * BLOCK;
      const side = BLOCK - GAP;
      const tone = getNumberedTone(block.charCodeAt(0) - FIRST_LETTER);
      const middle = { x: x + side / 2, y: y + side / 2 + GAP };
      const size = { width: side, height: side };
      return [
        { kind: "cell", x, y: y + GAP, ...size, tone, strength: BLOCK_STRENGTH },
        { kind: "text", ...middle, text: block, tone: "strong", size: "large" },
      ];
    }),
  );

const getNameMark = (text: string, x: number): Mark => ({
  kind: "text",
  x,
  y: NAME_HEIGHT,
  text,
  tone: "muted",
  anchor: "start",
});

const getMarks = (towers: readonly string[], goal: readonly string[]): Mark[] => [
  getNameMark("The blocks", STANDS.now),
  getNameMark("What they should be", STANDS.goal),
  {
    kind: "line",
    tone: "muted",
    points: [
      { x: 0, y: FLOOR + GAP },
      { x: SCENE.width, y: FLOOR + GAP },
    ],
  },
  ...getTowerMarks(towers, STANDS.now),
  ...getTowerMarks(goal, STANDS.goal),
];

const getRun = (values: LabValues): LabRun => {
  const puzzle = PUZZLES[values.puzzle ?? ""];
  if (puzzle === undefined) throw new RangeError("there is no such puzzle");
  const problem = getBlockProblem(puzzle.start, puzzle.goal);
  const plan = (getParallelPlan(problem) ?? []).map((step) =>
    step.map((action) => getRequiredItem(problem.actions, action)),
  );
  const getTowers = createSequence(puzzle.start, (towers, step) =>
    getMovedTowers(towers, getRequiredItem(plan, step - 1)),
  );
  return {
    stepName: "step",
    lastStep: plan.length,
    getFrame: (step) => ({
      note: "Graphplan works out what may hold after one step, two steps and so on, and looks back from the goal for a plan. Moves that do not get in each other’s way share a step.",
      marks: getMarks(getTowers(step), puzzle.goal),
      facts: [
        ["Steps", plan.length.toString()],
        ["Moves", plan.flat().length.toString()],
        ["Moves to choose from", problem.actions.length.toString()],
      ],
      table: {
        caption: "The plan so far",
        head: ["Step", "Moves"],
        rows: plan
          .slice(0, step)
          .map((moves, index) => [
            (index + 1).toString(),
            moves.map(({ block, to }) => `${block} onto ${to}`).join(", "),
          ]),
      },
    }),
  };
};

/** Plans how to rearrange blocks. */
export const blockLab: Lab = {
  id: "blocks",
  title: "Make a plan",
  section: "Reasoning and planning",
  summary:
    "Towers of blocks that are to become other towers. Only a block with nothing on it can be moved. The plan has the fewest steps there can be.",
  size: SCENE,
  settings: SETTINGS,
  getSources: () => ["reasoning/planning/getParallelPlan"],
  getRun,
};
