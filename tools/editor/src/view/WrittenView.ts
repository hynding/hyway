import type { HywayWrittenFile } from "hyway/core";
import type { Highlighter } from "../highlighting/loadHighlighter.ts";
import { askToolchain } from "../toolchain/askToolchain.ts";
import type { GameReport } from "../toolchain/ToolchainMessage.ts";
import type { Parts } from "./getParts.ts";
import { showCode } from "./showCode.ts";

const PICTURE = ".svg";
const RUST = ".rs";
const CHANGED = "● ";
const NOTES = {
  outdated: "As last written: fix the problems to see what your changes write.",
  rust: "Not laid out: rustfmt does not run in a browser.",
  changed: "Lines that differ from the project’s are marked.",
} as const;

const getEnding = (path: string): string => path.slice(path.lastIndexOf(".") + 1);

/** Shows what the open game's hyway files write, one file at a time. */
export class WrittenView {
  private readonly parts: Parts;
  private readonly highlighter: Highlighter;
  private folder = "";
  private files: readonly HywayWrittenFile[] = [];
  private changed: ReadonlySet<string> = new Set();
  private hasProblems = false;
  /** Counts what was asked to be shown, so that a late answer does not replace a newer one. */
  private turn = 0;

  constructor(parts: Parts, highlighter: Highlighter) {
    this.parts = parts;
    this.highlighter = highlighter;
    parts.written.addEventListener("change", () => void this.show());
  }

  /** Shows what a report holds; one with problems holds no files, and the last ones stay. */
  async update(folder: string, { files, changed, problems }: GameReport): Promise<void> {
    if (folder !== this.folder) this.files = [];
    this.folder = folder;
    this.hasProblems = problems.length > 0;
    if (!this.hasProblems) {
      this.files = files;
      this.changed = new Set(changed);
    }
    this.showChoices();
    await this.show();
  }

  /** Turns to the first file whose path from the game's folder starts with `start`. */
  async turnTo(start: string): Promise<void> {
    const file = this.files.find(({ path }) => path.startsWith(`${this.folder}/${start}`));
    if (file === undefined) return;
    this.parts.written.value = file.path;
    await this.show();
  }

  private showChoices(): void {
    const { written } = this.parts;
    const { value } = written;
    written.replaceChildren(
      ...this.files.map(({ path }) => {
        const name = path.replace(`${this.folder}/`, "");
        return new Option(this.changed.has(path) ? `${CHANGED}${name}` : name, path);
      }),
    );
    const isKept = this.files.some(({ path }) => path === value);
    written.value = isKept ? value : `${this.folder}/typescript/src/index.ts`;
  }

  private getNote(path: string): string {
    if (this.hasProblems) return NOTES.outdated;
    const notes = [
      ...(this.changed.has(path) ? [NOTES.changed] : []),
      ...(path.endsWith(RUST) ? [NOTES.rust] : []),
    ];
    return notes.join(" ");
  }

  private async show(): Promise<void> {
    this.turn += 1;
    const { turn, folder } = this;
    const { written, writtenNote, writtenPicture, writtenCode } = this.parts;
    const file = this.files.find(({ path }) => path === written.value);
    writtenNote.textContent = this.getNote(file?.path ?? "");
    writtenPicture.hidden = file?.path.endsWith(PICTURE) !== true;
    if (file === undefined) {
      writtenCode.replaceChildren();
      return;
    }
    if (!writtenPicture.hidden) {
      writtenPicture.src = `data:image/svg+xml,${encodeURIComponent(file.text)}`;
    }
    const { text, changedLines } = await askToolchain("layOut", { folder, file });
    const lines = await this.highlighter.getCodeLines(text, getEnding(file.path));
    if (turn === this.turn) showCode(writtenCode, lines, changedLines);
  }
}
