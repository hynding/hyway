import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywaySentence } from "../../HywaySentence.js";
import { getTypeScriptChange } from "../getTypeScriptChange.js";
import { getTypeScriptDocLines } from "../getTypeScriptDocLines.js";
import type { HywayScope } from "../HywayScope.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { HywayPageView } from "./HywayPageView.js";

type Setting = Extract<HywaySentence, { kind: "set" }>;

const SNAPSHOT = "snapshot";

const isSetting = (sentence: HywaySentence): sentence is Setting => sentence.kind === "set";

/** The sentences that give the page's fields, one for each. */
const getSettings = ({ start, fields }: HywayPageView): Setting[] => {
  const other = start.sentences.find(
    ({ kind, guard }) => guard !== null || (kind !== "set" && kind !== "let"),
  );
  if (other !== undefined) {
    throw new RangeError(
      `hyway cannot write "${other.text}" in "${start.phrase}" of a page, which only sets its fields`,
    );
  }
  const settings = start.sentences.filter(isSetting);
  for (const { name } of fields) {
    if (settings.some(({ field }) => field === name)) continue;
    throw new RangeError(`hyway cannot write "${start.phrase}": it does not set "${name}"`);
  }
  return settings;
};

/**
 * The function that gives the page's state for a game that has just started, which is dealt
 * first. Throws a RangeError for a field of the page that nothing sets, and for a sentence that
 * does anything but that.
 */
export function getDealtLines({ scope }: HywayPagePlan, view: HywayPageView): string[] {
  const { start, options } = view;
  const settings = getSettings(view);
  const own: HywayScope = { ...scope, item: start, locals: new Map() };
  const expressions = new TypeScriptExpressions(own, SNAPSHOT, SNAPSHOT);
  const lines = start.sentences.flatMap((sentence) =>
    sentence.kind === "let" ? [expressions.getDeclaration(sentence.name, sentence.value)] : [],
  );
  const taken = options.length === 0 ? "" : ", options: ViewOptions";
  return [
    ...getTypeScriptDocLines(start.description, ""),
    `function ${toCamelCase(start.phrase)}(engine: Engine${taken}): View {`,
    "const snapshot = engine.snapshot();",
    ...lines,
    "return {",
    "...snapshot,",
    "engine,",
    "events: [],",
    "waiting: [],",
    "dealing: true,",
    "isPlaying: true,",
    ...options.map(({ name }) => `${toCamelCase(name)}: options.${toCamelCase(name)},`),
    ...settings.map(
      (setting) =>
        `${getTypeScriptChange({ scope: own, expressions, stateName: SNAPSHOT }, setting)},`,
    ),
    "};",
    "}",
  ];
}
