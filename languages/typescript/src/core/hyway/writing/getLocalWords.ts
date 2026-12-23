import { typeNames } from "./typeNames.js";

/** How a yes or no name may start so that it reads as a question. */
const QUESTION = /^(is|has|can|should) /;
const QUESTION_WORD = "is";

/**
 * The words a language spells a name by, for a name a sentence introduces: a yes or no that
 * does not read as a question gains `is` (`eating` becomes `is eating`), as the naming rules ask.
 */
export function getLocalWords(name: string, type: string): string {
  const isPlain = type !== typeNames.yesOrNo || QUESTION.test(name);
  return isPlain ? name : `${QUESTION_WORD} ${name}`;
}
