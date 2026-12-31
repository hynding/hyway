import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";

const BOARD = "board";
const HOVERED = "hovered";
const IN_STATUS = /^status is ([a-z][a-z ]*)$/;

/** The parts of a page a look may speak of, and what finds each in the page's HTML. */
const PARTS: ReadonlyMap<string, string> = new Map([
  ["page", "body"],
  ["header", "header"],
  ["title", "h1"],
  ["numbers", ".score"],
  ["values", ".score b"],
  ["buttons", "header button"],
  ["links", ".engine a"],
  ["answer", ".answer"],
  [BOARD, ".stage"],
  ["message", ".message"],
  ["controls", ".controls button"],
  ["settings", ".settings"],
  ["fields", ".settings input"],
  ["settings button", ".settings button"],
  ["help", ".help"],
  ["overlay", ".overlay"],
  ["overlay text", ".overlay p"],
  ["overlay button", ".overlay button"],
  ["guide", ".guide li"],
]);

/**
 * What finds a part of the page in CSS, in a `state` where that is not "": `hovered`, or for the
 * board `status is won`, by what the page puts in its `data-status`. Throws a RangeError for a part
 * a page does not have and a state it is never in.
 */
export function getLookSelector(name: string, state: string): string {
  const selector = PARTS.get(name);
  if (selector === undefined) throw new RangeError(`hyway cannot find "${name}" in a page's look`);
  if (state === "") return selector;
  if (state === HOVERED) return `${selector}:hover`;
  const [status = ""] = getPlainCaptures(IN_STATUS, state) ?? [];
  if (name !== BOARD || status === "") {
    throw new RangeError(`hyway cannot tell when "${name}" is "${state}" in a page's look`);
  }
  return `${selector}[data-status="${toCamelCase(status)}"]`;
}
