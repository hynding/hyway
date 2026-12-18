/** Whether `ch` opens, closes or separates the entries of a flow collection. */
export function isFlowIndicator(ch: string): boolean {
  return ch === "," || ch === "[" || ch === "]" || ch === "{" || ch === "}";
}
