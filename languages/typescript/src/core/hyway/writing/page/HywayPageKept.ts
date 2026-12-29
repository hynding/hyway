/**
 * What a page keeps beside its game until the player does something else: whether it is the
 * `events` the last action reported, and the answers it keeps, by their names. `eventType` is
 * the phrase of the game's events, "" when the page does not read them.
 */
export interface HywayPageKept {
  readonly eventType: string;
  readonly answers: readonly { readonly name: string; readonly type: string }[];
}
