import type { HywayChunk } from "./HywayChunk.js";
import { getAlignedTables } from "./getAlignedTables.js";
import { getFormattedFields } from "./getFormattedFields.js";
import { getFormattedLogic } from "./getFormattedLogic.js";
import { getFormattedScenario } from "./getFormattedScenario.js";
import { getFormattedSteps } from "./getFormattedSteps.js";
import { getLineTree } from "./getLineTree.js";
import { getTreeLines } from "./getTreeLines.js";
import type { HywayLine } from "./HywayLine.js";

/** The labels a heading over the block may say already. */
const LABELS: ReadonlySet<string> = new Set([
  "Shape:",
  "Fields:",
  "Choices:",
  "Layout:",
  "Steps",
  "Sentences",
]);

/** The lines of a block without a label at its start. */
const getUnlabelled = (lines: readonly HywayLine[]): readonly HywayLine[] => {
  const [first, ...rest] = lines;
  return first !== undefined && LABELS.has(first.text) ? [...first.inner, ...rest] : lines;
};

const getSteps = (lines: readonly HywayLine[], itemKind: string): HywayLine[] => {
  const steps = getFormattedSteps(getUnlabelled(lines));
  // A wrapping has no heading over its steps.
  return itemKind === "" ? steps : [{ text: "Steps", inner: steps }];
};

/** A chunk of a block as `hyway format` writes it; `itemKind` is that of the item it is in, or "". */
export function getFormattedChunk({ kind, text }: HywayChunk, itemKind: string): string {
  if (kind === "native" || kind === "unknown") return text;
  if (kind === "scenario") return getFormattedScenario(text);
  const lines = text.split("\n");
  if (kind === "logic") return getFormattedLogic(lines).join("\n");
  const tree = getLineTree(lines);
  const written = {
    fields: () => getFormattedFields(getUnlabelled(tree), itemKind),
    steps: () => getSteps(tree, itemKind),
    settings: () => getAlignedTables(getUnlabelled(tree)),
    wraps: () => tree,
  }[kind]();
  return getTreeLines(written).join("\n");
}
