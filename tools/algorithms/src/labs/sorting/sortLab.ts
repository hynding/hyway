import { getDividedSolution, getShuffledArray, type DivisionRules } from "hyway/core";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { MARGIN, SCENE, SETTINGS } from "./constants.ts";

const BAR_GAP = 1;
const IDLE_STRENGTH = 0.35;

/** Numbers that are next to each other, and where the first of them is. */
interface Stretch {
  readonly from: number;
  readonly numbers: readonly number[];
}

/** Two sorted lists as one, and how many numbers were compared for it. */
const getMerged = (
  first: readonly number[],
  second: readonly number[],
): { merged: number[]; compareCount: number } => {
  const merged: number[] = [];
  let firstPlace = 0;
  let secondPlace = 0;
  while (firstPlace < first.length && secondPlace < second.length) {
    const number = first[firstPlace] ?? 0;
    const other = second[secondPlace] ?? 0;
    if (number <= other) {
      merged.push(number);
      firstPlace += 1;
    } else {
      merged.push(other);
      secondPlace += 1;
    }
  }
  const compareCount = merged.length;
  merged.push(...first.slice(firstPlace), ...second.slice(secondPlace));
  return { merged, compareCount };
};

/** What sorting went through: each stretch as it came out sorted, and the numbers compared for it. */
interface SortedStretch extends Stretch {
  readonly compareCount: number;
}

/** Merge sort, one stretch after another as they come out sorted. */
const getSortedStretches = (numbers: readonly number[]): SortedStretch[] => {
  const stretches: SortedStretch[] = [];
  const rules: DivisionRules<Stretch, readonly number[]> = {
    getParts: ({ from, numbers: part }) => {
      if (part.length < 2) return [];
      const half = Math.floor(part.length / 2);
      return [
        { from, numbers: part.slice(0, half) },
        { from: from + half, numbers: part.slice(half) },
      ];
    },
    getSolution: ({ from, numbers: part }, [first, second]) => {
      if (first === undefined || second === undefined) return part;
      const { merged, compareCount } = getMerged(first, second);
      stretches.push({ from, numbers: merged, compareCount });
      return merged;
    },
  };
  getDividedSolution({ from: 0, numbers }, rules);
  return stretches;
};

const getMarks = (numbers: readonly number[], last: Stretch | undefined): Mark[] => {
  const pitch = (SCENE.width - 2 * MARGIN) / numbers.length;
  const unit = (SCENE.height - 2 * MARGIN) / numbers.length;
  return numbers.map((number, place) => {
    const isLast =
      last !== undefined && place >= last.from && place < last.from + last.numbers.length;
    const height = number * unit;
    return {
      kind: "cell",
      x: MARGIN + place * pitch + BAR_GAP,
      y: SCENE.height - MARGIN - height,
      width: pitch - 2 * BAR_GAP,
      height,
      tone: isLast ? "second" : "first",
      strength: isLast ? 1 : IDLE_STRENGTH,
      label: number.toString(),
    };
  });
};

const getRun = (values: LabValues): LabRun => {
  const count = getNumberValue(values, "count");
  const ordered = Array.from({ length: count }, (_, index) => index + 1);
  const numbers = getShuffledArray(ordered, getValuesRandom(values));
  const stretches = getSortedStretches(numbers);
  return {
    stepName: "merge",
    lastStep: stretches.length,
    getFrame: (step) => {
      const soFar = stretches.slice(0, step);
      const current = [...numbers];
      for (const { from, numbers: merged } of soFar) current.splice(from, merged.length, ...merged);
      const compareCount = soFar.reduce((sum, stretch) => sum + stretch.compareCount, 0);
      return {
        note: "Half the numbers are sorted, then the other half, each in the same way, down to single numbers. What is left to do is to merge two sorted halves, in orange.",
        marks: getMarks(current, soFar.at(-1)),
        facts: [
          ["Numbers compared", compareCount.toString()],
          ["If each were compared with each", ((count * (count - 1)) / 2).toString()],
        ],
      };
    },
  };
};

/** Sorts numbers by halves. */
export const sortLab: Lab = {
  id: "sorting",
  title: "Divide and conquer",
  section: "Patterns",
  summary:
    "A problem too large to solve at once is cut into parts, each part is solved the same way, and the solutions are put together. Sorting by merging is the best known example.",
  size: SCENE,
  settings: SETTINGS,
  getSources: () => ["problem-solving/getDividedSolution"],
  getRun,
};
