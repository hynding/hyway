import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";
import { getFound } from "../getFound.js";
import { isStateless } from "../isStateless.js";
import { typeNames } from "../typeNames.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The text the page's item called `answer` makes of what the engine works out under `question`. */
const getAnswerCall = (
  { file, engine, scope, expressions }: HywayPagePlan,
  question: string,
  answer: string,
): string => {
  const asked = getFound(
    engine.asked.find(({ name }) => name === question),
    `"${question}" among what the engine works out`,
  );
  const item = getFound(
    file.items.find(({ phrase }) => phrase === answer),
    `"${answer}" among the page's own items`,
  );
  const taken = item.inputs.map(({ type }) => type);
  if (item.provides !== typeNames.text || taken.join() !== asked.type) {
    throw new RangeError(
      `hyway cannot answer "${question}" by "${answer}": it must take ${asked.type} and provide text`,
    );
  }
  const snapshot = isStateless(scope, item) ? "" : "engine.snapshot(), ";
  return `${expressions.getItemName(item)}(${snapshot}engine.${toCamelCase(question)}())`;
};

/**
 * What the page's buttons ask the game, each with the text of its answer; none for a page whose
 * buttons ask nothing. Throws a RangeError for a question the engine does not work out, and for an
 * answer that is no item of the page which makes a text of it.
 */
export function getQuestionLines(plan: HywayPagePlan): string[] {
  const questions = plan.page.buttons.flatMap(({ name, action, answer }) =>
    answer === null
      ? []
      : [`"${toHyphenated(name)}": () => ${getAnswerCall(plan, action, answer)},`],
  );
  return questions.length === 0 ? [] : ["questions: {", ...questions, "},"];
}
