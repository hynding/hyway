/** One of the algorithms a lab offers, with whatever else the lab asks of each. */
export interface LabMethod {
  readonly label: string;
  /** The library functions at work, each by its path in the library's core, without its ending. */
  readonly sources: readonly string[];
}
