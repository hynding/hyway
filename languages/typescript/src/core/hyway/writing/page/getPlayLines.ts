import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayPageButton } from "../../HywayPageButton.js";
import { getHostInputs } from "../engine/getHostInputs.js";
import { findFieldType } from "../findFieldType.js";
import { typeNames } from "../typeNames.js";
import { getAnswerCall } from "./getAnswerCall.js";
import { getAsked } from "./getAsked.js";
import { getControlId } from "./getControlId.js";
import { getEngineAction } from "./getEngineAction.js";
import { getReported } from "./getReported.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Played = NonNullable<HywayPageButton["played"]>;

/** What does the action once, with the fields of a `step` its inputs are named for. */
const getStep = (plan: HywayPagePlan, { phrase }: Played, stepType: string): string => {
  const names = getHostInputs(getEngineAction(plan, phrase)).map(({ name, type }) => {
    if (findFieldType(plan.scope, stepType, name) === type) return `step.${toCamelCase(name)}`;
    throw new RangeError(`hyway cannot play "${phrase}": ${stepType} has no ${type} "${name}"`);
  });
  return getReported(plan, phrase, `engine.${toCamelCase(phrase)}(${names.join(", ")})`);
};

const getPlay = (plan: HywayPagePlan, button: HywayPageButton, played: Played): string => {
  const { phrase } = button.action;
  const { type } = getAsked(plan.engine, phrase);
  const list = typeNames.getPresent(type);
  if (!typeNames.isList(list)) {
    throw new RangeError(`hyway cannot play "${phrase}", which is no list`);
  }
  const asked = typeNames.isOptional(type) ? "(asked ?? [])" : "asked";
  return [
    "() => {",
    ...(plan.kept === null ? [] : ["report();"]),
    `const asked = engine.${toCamelCase(phrase)}();`,
    "return {",
    `answer: ${getAnswerCall(plan, button, "asked")},`,
    `ms: ${played.ms},`,
    `steps: ${asked}.map((step) => () => { ${getStep(plan, played, typeNames.getItem(list))} }),`,
    "};",
    "}",
  ].join("\n");
};

/**
 * What the page's buttons play step by step; none for a page whose buttons play nothing. Throws a
 * RangeError for what is no list, and when its items lack what the action takes.
 */
export function getPlayLines(plan: HywayPagePlan): string[] {
  const plays = [...plan.page.buttons, ...plan.page.controls].flatMap((button) =>
    button.played === null
      ? []
      : [`"${getControlId(button.name)}": ${getPlay(plan, button, button.played)},`],
  );
  return plays.length === 0 ? [] : ["plays: {", ...plays, "},"];
}
