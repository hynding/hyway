import { typeNames } from "../typeNames.js";
import type { HywayPlaceholder } from "./HywayPlaceholder.js";

const PLACEHOLDER = /_([^_]+)_/g;

const getParameter = (type: string): string => {
  if (type === typeNames.number) return "{float}";
  return typeNames.isNumber(type) ? "{int}" : "{string}";
};

/** A step's sentence as a cucumber expression: a whole number, a number or a text per placeholder. */
export const getCucumberExpression = (
  sentence: string,
  placeholders: readonly HywayPlaceholder[],
): string =>
  sentence.replace(PLACEHOLDER, (_, name: string) =>
    getParameter(placeholders.find((candidate) => candidate.name === name)?.type ?? ""),
  );
