import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayPageButton } from "../../HywayPageButton.js";
import { getAnswerCall } from "./getAnswerCall.js";
import { getControlId } from "./getControlId.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * What answers one question: a page that keeps something keeps nothing but this answer from then
 * on, where the button says so.
 */
const getQuestion = (plan: HywayPagePlan, button: HywayPageButton): string => {
  const asked = `engine.${toCamelCase(button.action.phrase)}()`;
  if (plan.kept === null) return `() => ${getAnswerCall(plan, button, asked)}`;
  if (button.kept === null) {
    return `() => { report(); return ${getAnswerCall(plan, button, asked)}; }`;
  }
  const name = toCamelCase(button.kept);
  const answer = getAnswerCall(plan, button, `kept.${name}`);
  return `() => { kept = { ...NOTHING_KEPT, ${name}: ${asked} }; return ${answer}; }`;
};

/**
 * What the page's buttons ask the game, each with the text of its answer; none for a page whose
 * buttons ask nothing. Throws a RangeError for whatever `getAnswerCall` throws one for.
 */
export function getQuestionLines(plan: HywayPagePlan): string[] {
  const { buttons, controls } = plan.page;
  const questions = [...buttons, ...controls]
    .filter(({ answer, kept, played }) => played === null && (answer !== null || kept !== null))
    .map((button) => `"${getControlId(button.name)}": ${getQuestion(plan, button)},`);
  return questions.length === 0 ? [] : ["questions: {", ...questions, "},"];
}
