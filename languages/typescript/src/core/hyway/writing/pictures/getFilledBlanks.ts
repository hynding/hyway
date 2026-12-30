const BLANK = /\{([^{}]+)\}/g;

/** A text with the `values` in the blanks of their names (`{side}`); any other blank stays. */
export const getFilledBlanks = (text: string, values: Readonly<Record<string, string>>): string =>
  text.replace(BLANK, (blank, name: string) => values[name] ?? blank);
