/** Where a name's words break: spaces, underscores, hyphens, and a capital after a lowercase letter or digit. */
const WORD_BREAK = /[\s_-]+|(?<=[a-z0-9])(?=[A-Z])/;

/** `name`'s words, split at spaces, underscores, hyphens and camel humps, joined in PascalCase. */
export const toPascalCase = (name: string): string =>
  name
    .split(WORD_BREAK)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
