/** One `key: value` of a page's blocks. */
export interface PageEntry {
  readonly key: string;
  /** What stands after the colon, "" for nothing. */
  readonly value: string;
  /** The lines indented under it, without their indent. */
  readonly inner: readonly string[];
}
