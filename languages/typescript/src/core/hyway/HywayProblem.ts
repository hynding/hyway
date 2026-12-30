/**
 * What keeps a hyway file from being written out: the file's path from the project's root, the
 * 1-based line it is on, or null when nothing says which, and what is wrong.
 */
export interface HywayProblem {
  readonly path: string;
  readonly line: number | null;
  readonly message: string;
}
