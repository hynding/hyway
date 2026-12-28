import type { HywayDone } from "./HywayDone.js";

/** What an engine keeps itself, so that a host never gives it. */
const KEPT: ReadonlySet<string> = new Set(["options", "random"]);

/** The inputs of one thing an engine does that a host gives: a choice's word and numbers. */
export function getHostInputs({ inputs }: HywayDone): HywayDone["inputs"] {
  return inputs.filter(({ kind }) => !KEPT.has(kind));
}
