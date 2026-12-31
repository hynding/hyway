/** Where a hyway file is: its project's folder, its path from there, and its game's folder if it is in one. */
export interface HywayDocument {
  readonly root: string;
  readonly path: string;
  readonly folder: string | null;
}
