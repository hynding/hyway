import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayField } from "../../HywayField.js";
import { getDefaultExpressions } from "../getDefaultExpressions.js";
import { getTypeScriptDocLines } from "../getTypeScriptDocLines.js";
import { typeNames } from "../typeNames.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The fields of an interface, whose lists are not to be changed. */
const getFieldLines = ({ expressions }: HywayPagePlan, fields: readonly HywayField[]): string[] =>
  fields.flatMap(({ name, type, keys }) => [
    ...getTypeScriptDocLines(keys.about === undefined ? [] : [keys.about], ""),
    `readonly ${toCamelCase(name)}: ${typeNames.isList(type) ? "readonly " : ""}${expressions.getTypeName(type)};`,
  ]);

/** What the player may choose that the game knows nothing of, and what it is unless they do. */
const getOptionLines = (plan: HywayPagePlan, options: readonly HywayField[]): string[] => {
  if (options.length === 0) return [];
  const values = options.map((option) => {
    const type = typeNames.getItem(option.type);
    const said = getDefaultExpressions(option)
      .map((value) => plan.expressions.getValue(value, type))
      .join(", ");
    return `${toCamelCase(option.name)}: ${typeNames.isList(option.type) ? `[${said}]` : said},`;
  });
  return [
    "/** What the player may choose that the game knows nothing of. */",
    "interface ViewOptions {",
    ...getFieldLines(plan, options),
    "}",
    "",
    "const DEFAULT_VIEW_OPTIONS: ViewOptions = {",
    ...values,
    "};",
    "",
  ];
};

/**
 * The state a page has of its own as types, and what plays out what an action reported, above
 * everything else the page is written as. None for a page without one.
 */
export function getViewLines(plan: HywayPagePlan): string[] {
  const { view, expressions } = plan;
  if (view === null) return [];
  const { options, fields, eventType, step } = view;
  const events = `readonly ${expressions.getTypeName(eventType)}[]`;
  return [
    ...getOptionLines(plan, options),
    "/** What the page is playing out: one event at a time, or a new game as it is dealt. */",
    "interface Playing {",
    "/** What plays now: one event, or none. */",
    `readonly events: ${events};`,
    "/** What plays after it. */",
    `readonly waiting: ${events};`,
    "readonly dealing: boolean;",
    "readonly isPlaying: boolean;",
    "}",
    "",
    "/** The game as the page shows it, with what the page knows beside it. */",
    `interface View extends Snapshot, Playing${options.length === 0 ? "" : ", ViewOptions"} {`,
    "readonly engine: Engine;",
    ...getFieldLines(plan, fields),
    "}",
    "",
    "/** Puts what a function makes of the page's state in its place. */",
    "type Change = (getNext: (snapshot: View) => View) => void;",
    "",
    "/** Plays the first of `events`, with the others waiting for it. */",
    `const getPlaying = (events: ${events}): Playing => ({`,
    "events: events.slice(0, 1),",
    "waiting: events.slice(1),",
    "dealing: false,",
    "isPlaying: events.length > 0,",
    "});",
    "",
    "/** Takes in what has played out, and plays what waited for it. */",
    `const playNext = (state: View): View => ({ ...${toCamelCase(step.phrase)}(state), ...getPlaying(state.waiting) });`,
  ];
}
