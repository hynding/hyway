import type { HywaySources, HywayWrittenFile } from "hyway/core";

/** A game that is written in hyway: its folder from the project's root, its title and its hyway files. */
export interface ProjectGame {
  readonly folder: string;
  readonly title: string;
  readonly files: readonly HywayWrittenFile[];
}

/** What the editor edits, as `scripts/getProject.mjs` read it from the repository when it was built. */
export interface Project {
  readonly library: Pick<HywaySources, "maps" | "wrappings">;
  readonly games: readonly ProjectGame[];
}
