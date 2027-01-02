import type { HywayProblem, HywaySuggestion, HywayWrittenFile } from "hyway/core";

/** A part of a project: one game, or the wrappings when `folder` is null, as it is being written. */
export interface ProjectPart {
  readonly root: string;
  readonly folder: string | null;
  /** The files whose text is not on disk yet. */
  readonly unsaved: readonly HywayWrittenFile[];
}

/** A problem with the columns its line's words start and end at, both 0-based. */
export interface PlacedProblem extends HywayProblem {
  readonly start: number;
  readonly end: number;
}

/** What is wrong or seldom meant in a part of a project, and the phrases its files may use. */
export interface PartReport {
  readonly problems: readonly PlacedProblem[];
  readonly warnings: readonly PlacedProblem[];
  readonly glossary: readonly HywaySuggestion[];
}

/** What the extension asks of the toolchain, and what it is answered, by the name of the question. */
export interface ToolchainAnswers {
  readonly report: { readonly asked: ProjectPart; readonly answer: PartReport };
  readonly format: {
    readonly asked: ProjectPart & { readonly path: string };
    readonly answer: string;
  };
}

export type ToolchainName = keyof ToolchainAnswers;

/** A question as it goes to the worker; `id` finds its answer. */
export type ToolchainRequest = {
  readonly [Name in ToolchainName]: {
    readonly id: number;
    readonly name: Name;
    readonly asked: ToolchainAnswers[Name]["asked"];
  };
}[ToolchainName];

/** An answer as it comes back, or what went wrong. */
export type ToolchainReply =
  | {
      readonly id: number;
      readonly isFailed: false;
      readonly answer: ToolchainAnswers[ToolchainName]["answer"];
    }
  | { readonly id: number; readonly isFailed: true; readonly message: string };
