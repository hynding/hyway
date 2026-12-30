/**
 * A heading of a hyway file as an editor lists it: its phrase, the symbol of its item's kind
 * ("" for a title or a section), its level and its 1-based line.
 */
export interface HywayHeading {
  readonly phrase: string;
  readonly kind: string;
  readonly level: number;
  readonly line: number;
}
