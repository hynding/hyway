import { getRequiredItem } from "hyway/core";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getToggledText } from "../../lab/getToggledText.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { BOX, FACT_COLUMNS, RULES, SCENE, SETTINGS } from "./constants.ts";
import { FACT_PLACES } from "./FACT_PLACES.ts";
import { getRuleMarks } from "./getRuleMarks.ts";
import { RULE_METHODS } from "./RULE_METHODS.ts";

const [SEEN_FACTS = []] = FACT_COLUMNS;

const getReason = (rule: number | null): string =>
  rule === null ? "it is known" : getRequiredItem(RULES, rule).conditions.join(" and ");

const getRun = (values: LabValues): LabRun => {
  const { getShown, stepName, note } = getMethod(RULE_METHODS, values);
  const facts = getListedNumbers(values.known).flatMap((place) => SEEN_FACTS[place] ?? []);
  const found = getShown({ facts, rules: RULES }, values.goal ?? "");
  const shown = found ?? [];
  return {
    stepName,
    lastStep: shown.length,
    getFrame: (step) => {
      const soFar = shown.slice(0, step);
      return {
        note: found === null ? "It cannot be shown from what is known." : note,
        marks: getRuleMarks({
          known: new Set(facts),
          shown: new Set(soFar.map(({ fact }) => fact)),
          usedRules: new Set(soFar.flatMap(({ rule }) => (rule === null ? [] : [rule]))),
        }),
        facts: [
          ["Known at first", facts.length.toString()],
          ["Shown so far", step.toString()],
        ],
        table: {
          caption: "What holds, and why",
          head: ["It", "because it"],
          rows: soFar.map(({ fact, rule }) => [fact, getReason(rule)]),
        },
      };
    },
  };
};

/** Draws conclusions from facts by rules. */
export const ruleLab: Lab = {
  id: "rules",
  title: "Draw conclusions",
  section: "Reasoning and planning",
  summary:
    "What animal is it? On the left what can be seen of it, blue where it is so; to the right what follows from that by rules, a line from each condition.",
  size: SCENE,
  settings: [getMethodSetting(RULE_METHODS, "forward"), ...SETTINGS],
  pressing: {
    hint: "Press a fact on the left to say that it is so, or that it is not known.",
    reach: 20,
    getPressed: (values, { x, y }) => {
      const pressed = SEEN_FACTS.findIndex((fact) => {
        const place = FACT_PLACES.get(fact);
        if (place === undefined) return false;
        return x >= place.x && x < place.x + BOX.width && y >= place.y && y < place.y + BOX.height;
      });
      if (pressed === -1) return values;
      return { ...values, known: getToggledText(values.known ?? "", pressed.toString()) };
    },
  },
  getSources: (values) => getMethod(RULE_METHODS, values).sources,
  getRun,
};
