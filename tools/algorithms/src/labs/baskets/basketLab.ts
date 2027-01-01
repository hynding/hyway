import {
  type AssociationRule,
  getAssociationRules,
  getFrequentItemSets,
  getSortedItems,
} from "hyway/core";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import { getReadableShare } from "../../lab/getReadableShare.ts";
import { getToggledText } from "../../lab/getToggledText.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import type { Tone } from "../../lab/Tone.ts";
import { BASKETS, CELL, ITEMS, LEFT, SCENE, SETTINGS, TOP } from "./constants.ts";

const PERCENT = 100;
const GAP = 2;
const NAME_GAP = 6;
const EMPTY_STRENGTH = 0.35;

type Rule = AssociationRule<string>;

/** Each basket's items, with those put in or taken out by hand. */
const getBaskets = ({ changed }: LabValues): string[][] => {
  const toggled = new Set(getListedNumbers(changed));
  return BASKETS.map((basket, index) =>
    ITEMS.filter((_, item) => basket.includes(item) !== toggled.has(index * ITEMS.length + item)),
  );
};

/** The colour of an item in a basket beside a rule: what is given, what follows from it, or neither. */
const getItemTone = (item: string, basket: readonly string[], rule: Rule | undefined): Tone => {
  if (!basket.includes(item)) return "faint";
  if (rule?.given.every((given) => basket.includes(given)) !== true) return "muted";
  if (rule.given.includes(item)) return "first";
  return rule.implied.includes(item) ? "second" : "muted";
};

const getMarks = (baskets: readonly (readonly string[])[], rule: Rule | undefined): Mark[] => {
  const names = ITEMS.map((text, row): Mark => {
    const y = TOP + (row + 1 / 2) * CELL;
    return { kind: "text", x: LEFT - NAME_GAP, y, text, tone: "strong", anchor: "end" };
  });
  const cells = baskets.flatMap((basket, column) =>
    ITEMS.map((item, row): Mark => {
      const tone = getItemTone(item, basket, rule);
      return {
        kind: "cell",
        x: LEFT + column * CELL + GAP,
        y: TOP + row * CELL + GAP,
        width: CELL - 2 * GAP,
        height: CELL - 2 * GAP,
        tone,
        strength: tone === "faint" ? EMPTY_STRENGTH : 1,
        label: `basket ${column + 1}: ${basket.join(", ")}`,
      };
    }),
  );
  const numbers = baskets.map((_, column): Mark => ({
    kind: "text",
    x: LEFT + (column + 1 / 2) * CELL,
    y: TOP / 2,
    text: (column + 1).toString(),
    tone: "muted",
    size: "small",
  }));
  return [...names, ...cells, ...numbers];
};

const getNote = (rule: Rule | undefined): string => {
  if (rule === undefined) return "No rule holds often enough. Ask for less.";
  const [given, implied] = [rule.given, rule.implied].map((items) => items.join(" and "));
  const share = getReadableShare(rule.confidence);
  return `Who buys ${given ?? ""} (blue) buys ${implied ?? ""} (orange) too in ${share} of cases, ${getReadableNumber(rule.lift)} times as often as buyers on the whole.`;
};

const getRuleText = ({ given, implied }: Rule): string =>
  `${given.join(", ")} → ${implied.join(", ")}`;

const getRun = (values: LabValues): LabRun => {
  const baskets = getBaskets(values);
  const minSupport = getNumberValue(values, "support") / PERCENT;
  const minConfidence = getNumberValue(values, "confidence") / PERCENT;
  const rules = getSortedItems(
    getAssociationRules(baskets, { minSupport, minConfidence }),
    ({ lift }) => -lift,
  );
  const setCount = getFrequentItemSets(baskets, minSupport).length;
  return {
    stepName: "rule",
    firstStep: Math.min(rules.length, 1),
    lastStep: rules.length,
    getFrame: (step) => {
      const rule = rules[step - 1];
      return {
        note: getNote(rule),
        marks: getMarks(baskets, rule),
        facts: [
          ["Sets bought often enough", setCount.toString()],
          ["Rules", rules.length.toString()],
        ],
        table: {
          caption: "Rules, the most telling first",
          head: ["Rule", "Baskets", "Holds", "Lift"],
          rows: rules
            .slice(0, step)
            .map((found) => [
              getRuleText(found),
              getReadableShare(found.support),
              getReadableShare(found.confidence),
              getReadableNumber(found.lift),
            ]),
        },
      };
    },
  };
};

/** Finds what is bought together. */
export const basketLab: Lab = {
  id: "baskets",
  title: "What goes together",
  section: "Machine learning",
  summary:
    "Sixteen baskets, one in each column. The Apriori algorithm finds the sets of items that are often bought together, and the rules that follow from them.",
  size: SCENE,
  settings: SETTINGS,
  pressing: {
    hint: "Press a square to put an item into a basket or take it out.",
    reach: CELL,
    getPressed: (values, { x, y }) => {
      const column = Math.floor((x - LEFT) / CELL);
      const row = Math.floor((y - TOP) / CELL);
      if (BASKETS[column] === undefined || ITEMS[row] === undefined) return values;
      const name = (column * ITEMS.length + row).toString();
      return { ...values, changed: getToggledText(values.changed ?? "", name) };
    },
  },
  getSources: () => [
    "machine-learning/associations/getAssociationRules",
    "machine-learning/associations/getFrequentItemSets",
  ],
  getRun,
};
