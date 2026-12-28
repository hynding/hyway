/**
 * How a scenario writes a value of a type as text: the type of one value (`base`), whether
 * the text is a list of them and whether it may be nothing, whether one value is a choice
 * word (an event's is its kind), follows a pattern (`x,y`), is a number or a row of counts, and
 * what stands between the values of a list.
 */
export interface HywayWrittenForm {
  readonly base: string;
  readonly isList: boolean;
  readonly isOptional: boolean;
  readonly kind: "choice" | "pattern" | "number" | "rows";
  readonly separator: string;
}
