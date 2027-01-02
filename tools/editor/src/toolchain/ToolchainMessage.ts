import type { HywaySuggestion, HywayWrittenFile } from "hyway/core";
import type { Findings } from "./Findings.ts";

/** What came of a game: what it writes and which of that is not as the project has it. */
export interface GameReport extends Findings {
  readonly files: readonly HywayWrittenFile[];
  readonly changed: readonly string[];
  readonly glossary: readonly HywaySuggestion[];
}

/** A written-out file laid out, with the 0-based lines that the project's own does not have. */
export interface LaidOutFile {
  readonly text: string;
  readonly changedLines: readonly number[];
}

/** What the page asks of the toolchain, and what it is answered, by the name of the question. */
export interface ToolchainAnswers {
  readonly report: {
    readonly asked: { readonly folder: string; readonly files: readonly HywayWrittenFile[] };
    readonly answer: GameReport;
  };
  readonly format: {
    readonly asked: { readonly files: readonly HywayWrittenFile[] };
    readonly answer: readonly HywayWrittenFile[];
  };
  readonly layOut: {
    readonly asked: { readonly folder: string; readonly file: HywayWrittenFile };
    readonly answer: LaidOutFile;
  };
  /** Makes a game's written-out files ready to load under play/, which is all its answer says. */
  readonly makePlayable: {
    readonly asked: { readonly folder: string; readonly files: readonly HywayWrittenFile[] };
    readonly answer: null;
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
