/** The name a constant is written by in every language: its phrase in `UPPER_SNAKE_CASE`. */
export function getConstantName(phrase: string): string {
  return phrase.toUpperCase().replaceAll(" ", "_");
}
