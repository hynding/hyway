/**
 * A name a step's `let` keeps in the world for the steps after it: its type, and the phrase
 * its value is a call of ("" when it is not a call).
 */
export interface HywayKeptName {
  readonly name: string;
  readonly type: string;
  readonly phrase: string;
}
