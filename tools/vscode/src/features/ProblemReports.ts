import { join } from "node:path";
import type { HywaySuggestion } from "hyway/core";
import {
  Diagnostic,
  type DiagnosticCollection,
  DiagnosticSeverity,
  type LogOutputChannel,
  Range,
  Uri,
} from "vscode";
import { getUnsavedFiles } from "../project/getUnsavedFiles.ts";
import type { HywayDocument } from "../project/HywayDocument.ts";
import type { Toolchain } from "../toolchain/Toolchain.ts";
import type { PartReport, PlacedProblem } from "../toolchain/ToolchainMessage.ts";

type Part = Pick<HywayDocument, "root" | "folder">;

/** What is known of a part of a project that has had a file open. */
interface KnownPart {
  readonly part: Part;
  /** The timer of the report to come, or null when none is waited for. */
  timer: NodeJS.Timeout | null;
  isAsking: boolean;
  /** The files its last report had problems in. */
  marked: readonly Uri[];
  report: Promise<PartReport> | null;
}

/** How long typing rests before a game is written out again. */
const REST_MS = 200;

const getDiagnostic = ({ line, start, end, message }: PlacedProblem): Diagnostic => {
  const index = (line ?? 1) - 1;
  const diagnostic = new Diagnostic(
    new Range(index, start, index, end),
    message,
    DiagnosticSeverity.Error,
  );
  diagnostic.source = "hyway";
  return diagnostic;
};

interface ReportsOptions {
  readonly toolchain: Toolchain;
  readonly marks: DiagnosticCollection;
  readonly log: LogOutputChannel;
}

/** Keeps the problems of every game that has had a file open, and the phrases its files may use. */
export class ProblemReports {
  private readonly options: ReportsOptions;
  private readonly known = new Map<string, KnownPart>();

  constructor(options: ReportsOptions) {
    this.options = options;
  }

  /** Reports on a part once its text rests; one report of it is made at a time. */
  refresh(part: Part): void {
    this.plan(this.getKnown(part));
  }

  /** Reports again on every part of the project at `root`, whose shared files changed. */
  refreshProject(root: string): void {
    for (const known of this.known.values()) if (known.part.root === root) this.plan(known);
  }

  /** The phrases that may be written in a part, as of its last report; none when that failed. */
  async getGlossary(part: Part): Promise<readonly HywaySuggestion[]> {
    const known = this.getKnown(part);
    try {
      return (await (known.report ?? this.report(known))).glossary;
    } catch {
      return [];
    }
  }

  dispose(): void {
    for (const { timer } of this.known.values()) if (timer !== null) clearTimeout(timer);
  }

  private getKnown(part: Part): KnownPart {
    const key = JSON.stringify([part.root, part.folder]);
    const known = this.known.get(key);
    if (known !== undefined) return known;
    const added = { part, timer: null, isAsking: false, marked: [], report: null };
    this.known.set(key, added);
    return added;
  }

  private plan(known: KnownPart): void {
    if (known.timer !== null) clearTimeout(known.timer);
    known.timer = setTimeout(() => {
      known.timer = null;
      if (known.isAsking) this.plan(known);
      else void this.report(known).catch(() => undefined);
    }, REST_MS);
  }

  private async report(known: KnownPart): Promise<PartReport> {
    const { toolchain, log } = this.options;
    const { root, folder } = known.part;
    known.isAsking = true;
    const asked = toolchain.ask("report", { root, folder, unsaved: getUnsavedFiles(root) });
    known.report ??= asked;
    try {
      const report = await asked;
      known.report = asked;
      this.mark(known, report);
      return report;
    } catch (error) {
      if (known.report === asked) known.report = null;
      log.error(`${folder ?? "wrappings"}: ${error instanceof Error ? error.message : "failed"}`);
      throw error;
    } finally {
      known.isAsking = false;
    }
  }

  private mark(known: KnownPart, { problems }: PartReport): void {
    const { marks } = this.options;
    for (const uri of known.marked) marks.delete(uri);
    known.marked = [...new Set(problems.map(({ path }) => path))].map((path) => {
      const uri = Uri.file(join(known.part.root, path));
      marks.set(uri, problems.filter((problem) => problem.path === path).map(getDiagnostic));
      return uri;
    });
  }
}
