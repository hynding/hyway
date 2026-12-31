import { getMasked } from "./getMasked.js";

const JOINT = /\b(?:smaller|larger) of | and /g;
const AND = " and ";

/**
 * The parts of `text` between its `and`s. The `and` of `smaller of a and b` joins two
 * numbers, not two conditions, so it parts nothing, and neither does one in parentheses.
 */
export function getAndTerms(text: string): string[] {
  const terms: string[] = [];
  let start = 0;
  let openPicks = 0;
  for (const joint of getMasked(text).matchAll(JOINT)) {
    if (joint[0] !== AND) {
      openPicks += 1;
    } else if (openPicks > 0) {
      openPicks -= 1;
    } else {
      terms.push(text.slice(start, joint.index));
      start = joint.index + AND.length;
    }
  }
  return [...terms, text.slice(start)];
}
