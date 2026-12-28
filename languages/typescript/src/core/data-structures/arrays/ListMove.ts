/** A move of items from the end of one list to the end of another, both by their places. */
export interface ListMove {
  /** The place of the list they leave. */
  from: number;
  /** The place of the list they join. */
  to: number;
  /** How many items move. */
  count: number;
}
