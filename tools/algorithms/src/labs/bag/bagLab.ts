import { getRequiredItem } from "hyway/core";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { CELL, LEFT, MAX_ROOM, SCENE, SETTINGS, THINGS, TOP } from "./constants.ts";
import { getBestPackings } from "./getBestPackings.ts";
import { getGreedyPacking } from "./getGreedyPacking.ts";
import type { Packing } from "./Packing.ts";

const GAP = 1;
const NAME_GAP = 8;
const SOLVED_STRENGTH = 0.25;
const LAST_STRENGTH = 0.6;

type SolvedBag = ReturnType<typeof getBestPackings>[number];

/** The names of the rows, a thing more in each, and the numbers of the columns. */
const getNameMarks = (): Mark[] => {
  const rows = ["nothing", ...THINGS.map(({ name, weight }) => `+ ${name} (${weight})`)];
  const names = rows.map((text, row): Mark => {
    const y = TOP + (row + 1 / 2) * CELL.height;
    return { kind: "text", x: LEFT - NAME_GAP, y, text, tone: "strong", anchor: "end" };
  });
  const rooms = Array.from({ length: MAX_ROOM + 1 }, (_, room): Mark => {
    const x = LEFT + (room + 1 / 2) * CELL.width;
    return { kind: "text", x, y: TOP / 2, text: room.toString(), tone: "muted", size: "small" };
  });
  return [...names, ...rooms];
};

const getSolvedMarks = ({ count, room, packing }: SolvedBag, strength: number): Mark[] => {
  const x = LEFT + room * CELL.width;
  const y = TOP + count * CELL.height;
  const size = { width: CELL.width - 2 * GAP, height: CELL.height - 2 * GAP };
  const middle = { x: x + CELL.width / 2, y: y + CELL.height / 2 };
  const text = getReadableNumber(packing.worth);
  return [
    { kind: "cell", x: x + GAP, y: y + GAP, ...size, tone: "first", strength },
    { kind: "text", ...middle, text, tone: "strong", size: "small" },
  ];
};

const getNames = ({ things }: Packing): string =>
  things.length === 0
    ? "nothing"
    : things.map((thing) => getRequiredItem(THINGS, thing).name).join(", ");

const getRun = (values: LabValues): LabRun => {
  const room = getNumberValue(values, "room");
  const solved = getBestPackings(room);
  const best = getRequiredItem(solved, solved.length - 1).packing;
  const greedy = getGreedyPacking(room);
  return {
    stepName: "problem",
    lastStep: solved.length,
    getFrame: (step) => {
      const soFar = solved.slice(0, step);
      return {
        note: "Each cell is a smaller problem: the most that can be got of the things down to its row, with the room of its column. Each is solved once from two above it, and remembered. Empty ones never came up.",
        marks: [
          ...getNameMarks(),
          ...soFar.flatMap((bag, index) =>
            getSolvedMarks(bag, index === step - 1 ? LAST_STRENGTH : SOLVED_STRENGTH),
          ),
        ],
        facts: [
          ["Problems solved", step.toString()],
          ["Ways to fill a bag", (2 ** THINGS.length).toString()],
        ],
        table: {
          caption: "What goes into the bag",
          head: ["Method", "Things", "Worth"],
          rows: [
            ["Dynamic programming", getNames(best), getReadableNumber(best.worth)],
            ["Greedy, by worth for weight", getNames(greedy), getReadableNumber(greedy.worth)],
          ],
        },
      };
    },
  };
};

/** Packs a bag as well as can be. */
export const bagLab: Lab = {
  id: "bag",
  title: "Remember, or be greedy",
  section: "Patterns",
  summary:
    "What to take when the bag does not hold everything? Dynamic programming solves every smaller bag that comes up once and finds the best. A greedy selection takes the best bargain each time, which is quick and not always best.",
  size: SCENE,
  settings: SETTINGS,
  getSources: () => ["problem-solving/getMemoizedSolution", "problem-solving/getGreedySelection"],
  getRun,
};
