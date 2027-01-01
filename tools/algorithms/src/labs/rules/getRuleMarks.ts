import type { Mark } from "../../lab/Mark.ts";
import { BOX, RULES } from "./constants.ts";
import { FACT_PLACES } from "./FACT_PLACES.ts";

const KNOWN_STRENGTH = 0.35;
const SHOWN_STRENGTH = 0.45;
const IDLE_STRENGTH = 1;

/** What is known, and what has been shown so far. */
interface RuleScene {
  readonly known: ReadonlySet<string>;
  readonly shown: ReadonlySet<string>;
  readonly usedRules: ReadonlySet<number>;
}

const getLineMarks = (usedRules: RuleScene["usedRules"]): Mark[] => {
  const lines = RULES.flatMap(({ conditions, conclusion }, rule) =>
    conditions.flatMap((condition): Mark[] => {
      const from = FACT_PLACES.get(condition);
      const to = FACT_PLACES.get(conclusion);
      if (from === undefined || to === undefined) return [];
      const isUsed = usedRules.has(rule);
      const points = [
        { x: from.x + BOX.width, y: from.y + BOX.height / 2 },
        { x: to.x, y: to.y + BOX.height / 2 },
      ];
      return [
        {
          kind: "line",
          points,
          tone: isUsed ? "second" : "faint",
          label: `${conditions.join(" and ")}: ${conclusion}`,
        },
      ];
    }),
  );
  // Those in use last, so that none of the others covers them.
  return lines.sort(
    (line, other) => Number(line.tone === "second") - Number(other.tone === "second"),
  );
};

/** The facts, those known in blue and those shown in orange, and the rules between them. */
export const getRuleMarks = ({ known, shown, usedRules }: RuleScene): Mark[] => [
  ...getLineMarks(usedRules),
  ...[...FACT_PLACES].flatMap(([fact, { x, y }]): Mark[] => {
    const isShown = shown.has(fact);
    const isKnown = known.has(fact);
    const box = { kind: "cell", x, y, ...BOX } as const;
    const knownStrength = isKnown ? KNOWN_STRENGTH : IDLE_STRENGTH;
    const middle = { x: x + BOX.width / 2, y: y + BOX.height / 2 };
    const look: Mark = isShown
      ? { ...box, tone: "second", strength: SHOWN_STRENGTH }
      : { ...box, tone: isKnown ? "first" : "faint", strength: knownStrength };
    return [look, { kind: "text", ...middle, text: fact, tone: "strong" }];
  }),
];
