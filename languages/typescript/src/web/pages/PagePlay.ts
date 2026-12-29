/** Something a page does step by step, such as playing a solution. */
export interface PagePlay {
  /** What the page says about it, shown like the answer to a question. */
  readonly answer: string;
  /** The milliseconds before each step. */
  readonly ms: number;
  readonly steps: readonly (() => void)[];
}
