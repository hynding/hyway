const VOWEL = /^[aeiou]/;

/** The phrase after `a` or `an`, for a sentence of a doc comment: `an event`, `a status`. */
export function getWithArticle(phrase: string): string {
  return `${VOWEL.test(phrase) ? "an" : "a"} ${phrase}`;
}
