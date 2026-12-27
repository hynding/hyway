/**
 * What a library function's declaration says, in its language's own words: each input with
 * the type it is taken as, and the type of what the function gives. An input that is taken
 * apart where it is declared has no name.
 */
export interface HywaySignature {
  readonly inputs: readonly { readonly name: string | null; readonly type: string }[];
  readonly provides: string;
}
