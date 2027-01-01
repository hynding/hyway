import type { DecisionTree } from "@/core/machine-learning/decision-trees/DecisionTree";
import type { DecisionTreeOptions } from "@/core/machine-learning/decision-trees/DecisionTreeOptions";
import type { IsolationForestOptions } from "@/core/machine-learning/isolation-forests/IsolationForestOptions";
import type { IsolationTree } from "@/core/machine-learning/isolation-forests/IsolationTree";
import type { RandomForestOptions } from "@/core/machine-learning/random-forests/RandomForestOptions";

/** Every option the machine learning scenarios name, by its canonical name. */
type AnyOptions = DecisionTreeOptions & RandomForestOptions & IsolationForestOptions;

const OPTION_KEYS: Readonly<Record<string, keyof AnyOptions>> = {
  "max depth": "maxDepth",
  "min samples split": "minSamplesSplit",
  "feature count": "featureCount",
  "tree count": "treeCount",
  "sample size": "sampleSize",
};

/** Items written "a,b,c"; an empty text is no items. */
export const parseList = (text: string): string[] => (text === "" ? [] : text.split(","));

/** Numbers written "1,2.5,3". */
export const parseNumbers = (text: string): number[] => parseList(text).map(Number);

/** Options from a two-column table of canonical option names and values. */
export const parseOptions = (rows: readonly (readonly string[])[]): AnyOptions => {
  const options: Record<string, number> = {};
  for (const [name = "", value = ""] of rows) {
    const key = OPTION_KEYS[name];
    if (key === undefined) throw new Error(`unknown option "${name}"`);
    options[key] = Number(value);
  }
  return options;
};

/** Feature values and labels from a table whose last column, "label", names each row's label. */
export const parseTrainingSet = (
  rows: readonly (readonly string[])[],
): { samples: number[][]; labels: string[] } => {
  const body = rows.slice(1);
  return {
    samples: body.map((row) => row.slice(0, -1).map(Number)),
    labels: body.map((row) => row.at(-1) ?? ""),
  };
};

/** Feature values from a table with a header row. */
export const parseSamples = (rows: readonly (readonly string[])[]): number[][] =>
  rows.slice(1).map((row) => row.map(Number));

/** A decision tree written "(f0 <= 2.5 ? a : b)". */
export const getTreeText = (tree: DecisionTree<string | number>): string =>
  tree.kind === "leaf"
    ? String(tree.label)
    : `(f${tree.feature} <= ${tree.threshold} ? ${getTreeText(tree.atOrBelow)} : ${getTreeText(tree.above)})`;

/** An isolation tree written "(f0 <= 5.5 ? [2] : [1])". */
export const getIsolationTreeText = (tree: IsolationTree): string =>
  tree.kind === "leaf"
    ? `[${tree.size}]`
    : `(f${tree.feature} <= ${tree.threshold} ? ${getIsolationTreeText(tree.atOrBelow)} : ${getIsolationTreeText(tree.above)})`;

/** A random that returns `values` in order, starting over after the last. */
export const getScriptedRandom = (values: readonly number[]): (() => number) => {
  let next = 0;
  return () => {
    const value = values[next % values.length];
    next++;
    if (value === undefined) throw new Error("no random numbers were given");
    return value;
  };
};
