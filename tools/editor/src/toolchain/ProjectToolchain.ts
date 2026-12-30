import {
  getFormattedHywayGame,
  getHywayGameReport,
  getHywayGlossary,
  type HywayWrittenFile,
} from "hyway/core";
import type { Project } from "../project/Project.ts";
import { getChangedLines } from "./getChangedLines.ts";
import { getLaidOutText } from "./getLaidOutText.ts";
import type { GameReport, LaidOutFile, ToolchainAnswers } from "./ToolchainMessage.ts";

const PICTURE = ".svg";

/** Answers what the page asks about a project's games by running hyway's own toolchain. */
export class ProjectToolchain {
  private readonly project: Project;
  /** By game folder: what the project's own hyway files write, by path. */
  private readonly written = new Map<string, ReadonlyMap<string, string>>();

  constructor(project: Project) {
    this.project = project;
  }

  report({ folder, files }: ToolchainAnswers["report"]["asked"]): GameReport {
    const { library } = this.project;
    const report = getHywayGameReport(files, folder, library);
    const own = this.getWritten(folder);
    return {
      ...report,
      changed: report.files
        .filter(({ path, text }) => own.get(path) !== text)
        .map(({ path }) => path),
      glossary: getHywayGlossary(
        files.map(({ text }) => text),
        library.wrappings,
      ),
    };
  }

  format({ files }: ToolchainAnswers["format"]["asked"]): HywayWrittenFile[] {
    return getFormattedHywayGame(files, this.project.library.wrappings);
  }

  async layOut({ folder, file }: ToolchainAnswers["layOut"]["asked"]): Promise<LaidOutFile> {
    const { path } = file;
    const text = await getLaidOutText(file);
    const own = this.getWritten(folder).get(path);
    if (own === file.text || path.endsWith(PICTURE)) return { text, changedLines: [] };
    const before = own === undefined ? "" : await getLaidOutText({ path, text: own });
    return { text, changedLines: getChangedLines(before, text) };
  }

  /** What the project's own files of a game write, worked out once. */
  private getWritten(folder: string): ReadonlyMap<string, string> {
    const known = this.written.get(folder);
    if (known !== undefined) return known;
    const files = this.project.games.find((game) => game.folder === folder)?.files ?? [];
    const report = getHywayGameReport(files, folder, this.project.library);
    const written = new Map(report.files.map(({ path, text }) => [path, text]));
    this.written.set(folder, written);
    return written;
  }
}
