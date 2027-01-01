/** A fact as a method comes to it: by a rule, by its index, or because it is known. */
export interface ShownRule {
  readonly fact: string;
  readonly rule: number | null;
}
