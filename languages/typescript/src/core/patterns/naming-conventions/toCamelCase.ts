import { toPascalCase } from "./toPascalCase.js";

/** `name`'s words, split at spaces, underscores and hyphens, joined in camelCase. */
export const toCamelCase = (name: string): string => {
  const pascalCased = toPascalCase(name);
  return pascalCased.charAt(0).toLowerCase() + pascalCased.slice(1);
};
