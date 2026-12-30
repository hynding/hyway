import type { HywayWrittenFile } from "hyway/core";
import type { Project, ProjectGame } from "./Project.ts";

/** A file as it was changed here, and the project's text it was changed from; null for a new file. */
interface Draft {
  readonly text: string;
  readonly base: string | null;
}

/** What a draft is to the project: `outdated` when the project's file has changed since. */
export type DraftState = "same" | "changed" | "new" | "outdated";

const KEY = "hyway-editor:";

const isDraft = (value: unknown): value is Draft =>
  typeof value === "object" && value !== null && "text" in value && "base" in value;

const readDraft = (storage: Storage, path: string): Draft | null => {
  const stored = storage.getItem(`${KEY}${path}`);
  if (stored === null) return null;
  const draft: unknown = JSON.parse(stored);
  return isDraft(draft) ? draft : null;
};

/** The files of a project with what was changed here, which the browser keeps until it is undone. */
export class Drafts {
  private readonly texts: ReadonlyMap<string, string>;
  private readonly storage: Storage;

  constructor(project: Project, storage: Storage) {
    this.texts = new Map(
      project.games.flatMap(({ files }) => files.map(({ path, text }) => [path, text] as const)),
    );
    this.storage = storage;
  }

  getState(path: string): DraftState {
    const draft = readDraft(this.storage, path);
    if (draft === null) return "same";
    const text = this.texts.get(path) ?? null;
    if (text === null) return "new";
    return text === draft.base ? "changed" : "outdated";
  }

  getText(path: string): string {
    return readDraft(this.storage, path)?.text ?? this.texts.get(path) ?? "";
  }

  /** The files of a game as they are here, in the order of their paths, new ones among them. */
  getFiles({ folder, files }: ProjectGame): HywayWrittenFile[] {
    const known = files.map(({ path }) => path);
    const added = this.getChangedPaths().filter((path) => path.startsWith(`${folder}/`));
    return [...new Set([...known, ...added])]
      .sort()
      .map((path) => ({ path, text: this.getText(path) }));
  }

  /** Every file that is not as the project has it. */
  getChangedPaths(): string[] {
    return Object.keys(this.storage)
      .filter((key) => key.startsWith(KEY))
      .map((key) => key.slice(KEY.length))
      .sort();
  }

  /** Keeps `text` as the file's, or nothing when it is the project's own again. */
  keep(path: string, text: string): void {
    const own = this.texts.get(path) ?? null;
    if (text === own) {
      this.undo(path);
      return;
    }
    const base = readDraft(this.storage, path)?.base ?? own;
    this.storage.setItem(`${KEY}${path}`, JSON.stringify({ text, base }));
  }

  undo(path: string): void {
    this.storage.removeItem(`${KEY}${path}`);
  }
}
