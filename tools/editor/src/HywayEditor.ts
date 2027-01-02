import {
  getHywayOutline,
  getRequiredItem,
  type HywayProblem,
  type HywaySuggestion,
  toHyphenated,
} from "hyway/core";
import { createQuietRunner } from "./createQuietRunner.ts";
import type { Highlighter } from "./highlighting/loadHighlighter.ts";
import type { Drafts } from "./project/Drafts.ts";
import type { Project, ProjectGame } from "./project/Project.ts";
import { askToolchain } from "./toolchain/askToolchain.ts";
import type { Findings } from "./toolchain/Findings.ts";
import type { GameReport } from "./toolchain/ToolchainMessage.ts";
import { createListButton } from "./view/createListButton.ts";
import type { Parts } from "./view/getParts.ts";
import { showChanges } from "./view/showChanges.ts";
import { showProblems } from "./view/showProblems.ts";
import { TrialView } from "./view/TrialView.ts";
import { WrittenView } from "./view/WrittenView.ts";
import { WritingArea } from "./writing/WritingArea.ts";

/** How long typing rests before the game is written out again. */
const QUIET_MS = 200;
const TITLE_LEVEL = 1;
/** What a file writes that is most worth seeing beside it; a topic's is the game's code. */
const WRITTEN_FOR: Readonly<Record<string, string>> = {
  "page.hyway": "ui/page.ts",
  "pictures.hyway": "ui/svg/",
};
const CODE = "typescript/src/index.ts";

const getName = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

/** What the editor works with; each is made before it. */
interface EditorTools {
  readonly project: Project;
  readonly drafts: Drafts;
  readonly parts: Parts;
  readonly highlighter: Highlighter;
}

/** The editor's page: one game and one of its files open, and what the toolchain says of them. */
export class HywayEditor {
  private readonly tools: EditorTools;
  private readonly writing: WritingArea;
  private readonly written: WrittenView;
  private readonly trial: TrialView;
  private readonly askForReport: () => void;
  private game: ProjectGame;
  private path = "";
  private findings: Findings = { problems: [], warnings: [] };
  private glossary: readonly HywaySuggestion[] = [];

  constructor(tools: EditorTools) {
    this.tools = tools;
    const { parts, highlighter, project } = tools;
    this.game = getRequiredItem(project.games, 0);
    this.written = new WrittenView(parts, highlighter);
    this.trial = new TrialView(parts, (problem) => {
      this.goTo(problem);
    });
    this.askForReport = createQuietRunner(() => this.report(), QUIET_MS);
    this.writing = new WritingArea(parts.writing, {
      highlighter,
      getGlossary: () => this.glossary,
      hearChange: (text) => {
        this.keep(text);
      },
    });
    this.bindControls();
  }

  /** Opens the file at `path`, and its game; the first game's own file when there is none. */
  async open(path: string): Promise<void> {
    const { project, drafts, parts } = this.tools;
    const game = project.games.find(({ folder }) => path.startsWith(`${folder}/`));
    const files = drafts.getFiles(game ?? this.game).map((file) => file.path);
    const isAnother = game !== undefined && game !== this.game;
    this.game = game ?? this.game;
    if (isAnother) this.trial.clear();
    this.path = files.includes(path) ? path : `${this.game.folder}/hyway/game.hyway`;
    history.replaceState(null, "", `#${this.path}`);
    parts.game.value = this.game.folder;
    parts.buildCommand.textContent = `npm run hyway -- build ${getName(this.game.folder)}`;
    this.writing.open(this.path, drafts.getText(this.path));
    this.showFile();
    if (isAnother || this.glossary.length === 0) await this.report();
    await this.written.turnTo(WRITTEN_FOR[getName(this.path)] ?? CODE);
  }

  private bindControls(): void {
    const { parts, project } = this.tools;
    parts.game.replaceChildren(
      ...project.games.map(({ title, folder }) => new Option(title, folder)),
    );
    parts.game.addEventListener("change", () => void this.open(`${parts.game.value}/`));
    parts.format.addEventListener("click", () => void this.format());
    parts.changes.addEventListener("click", () => {
      const isHidden = parts.changesPanel.toggleAttribute("hidden");
      parts.changes.setAttribute("aria-expanded", String(!isHidden));
    });
    parts.newTopic.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.addTopic(parts.topicName.value);
    });
    addEventListener("hashchange", () => {
      const path = location.hash.slice(1);
      if (path !== this.path) void this.open(path);
    });
  }

  private keep(text: string): void {
    this.tools.drafts.keep(this.path, text);
    this.showFile();
    this.askForReport();
  }

  private async undo(path: string): Promise<void> {
    const { drafts } = this.tools;
    drafts.undo(path);
    if (path === this.path && drafts.getText(path) !== "") {
      this.writing.rewrite(drafts.getText(path));
      this.showFile();
    } else {
      await this.open(this.path);
    }
    this.askForReport();
  }

  private async addTopic(name: string): Promise<void> {
    const { drafts, parts } = this.tools;
    const path = `${this.game.folder}/hyway/${toHyphenated(name)}.hyway`;
    const isThere = drafts.getFiles(this.game).some((file) => file.path === path);
    if (!isThere) drafts.keep(path, `# ${this.game.title} ${name}\n`);
    parts.topicName.value = "";
    await this.open(path);
    this.askForReport();
  }

  private async format(): Promise<void> {
    const { drafts, parts } = this.tools;
    const { path } = this;
    const before = drafts.getText(path);
    try {
      const files = await askToolchain("format", { files: drafts.getFiles(this.game) });
      const text = files.find((file) => file.path === path)?.text ?? before;
      // What was typed meanwhile is not to be lost.
      if (path === this.path && drafts.getText(path) === before) this.writing.rewrite(text);
    } catch (error) {
      parts.status.textContent = `Cannot format: ${error instanceof Error ? error.message : ""}`;
    }
  }

  /** Writes the game out as it is here, and shows what came of it. */
  private async report(): Promise<void> {
    const { drafts, parts } = this.tools;
    const { game } = this;
    parts.status.textContent = "Writing out…";
    const report = await askToolchain("report", {
      folder: game.folder,
      files: drafts.getFiles(game),
    });
    if (game !== this.game) return;
    const { problems, warnings, files, changed } = report;
    this.findings = { problems, warnings };
    this.glossary = report.glossary;
    this.showProblems();
    parts.status.textContent =
      problems.length > 0
        ? "Not written out"
        : `${files.length} files written out, ${changed.length} changed`;
    await Promise.all([this.written.update(game.folder, report), this.try(report)]);
  }

  /** Plays the game and runs its scenarios; what fails there are problems too. */
  private async try({ files, problems }: GameReport): Promise<void> {
    if (problems.length > 0) {
      this.trial.markOutdated();
      return;
    }
    const { folder } = this.game;
    const hywayFiles = this.tools.drafts.getFiles(this.game);
    const failed = await this.trial.update({ folder, hywayFiles, files });
    if (failed === null) return;
    this.findings = { ...this.findings, problems: failed };
    this.showProblems();
  }

  private showProblems(): void {
    this.writing.showProblems(this.findings);
    showProblems(this.tools.parts, this.findings, this.goTo);
  }

  private readonly goTo = ({ path, line }: HywayProblem): void => {
    if (path !== this.path) void this.open(path);
    this.writing.goTo(line ?? 1);
  };

  private showFile(): void {
    const { drafts, parts } = this.tools;
    parts.path.textContent = this.path;
    parts.outdated.hidden = drafts.getState(this.path) !== "outdated";
    parts.files.replaceChildren(
      ...drafts.getFiles(this.game).map(({ path }) => {
        const mark = drafts.getState(path) === "same" ? "" : "changed";
        const item = createListButton({
          text: getName(path),
          mark,
          press: () => void this.open(path),
        });
        if (path === this.path) item.firstElementChild?.setAttribute("aria-current", "true");
        return item;
      }),
    );
    parts.outline.replaceChildren(
      ...getHywayOutline(drafts.getText(this.path))
        .filter(({ level }) => level > TITLE_LEVEL)
        .map(({ phrase, kind, line }) =>
          createListButton({
            text: phrase,
            mark: kind,
            press: () => {
              this.writing.goTo(line);
            },
          }),
        ),
    );
    showChanges(parts, drafts, (path) => void this.undo(path));
    this.writing.showProblems(this.findings);
  }
}
