/** Where an `Anchors` checkpoint was taken, to roll back to. */
export interface Checkpoint {
  readonly journalLength: number;
  readonly expansion: number;
}
