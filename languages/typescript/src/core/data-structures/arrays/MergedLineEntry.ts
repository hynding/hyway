export interface MergedLineEntry<T> {
  value: T;
  /** Indices in the input line that produced this entry (two when merged). */
  sources: number[];
}
