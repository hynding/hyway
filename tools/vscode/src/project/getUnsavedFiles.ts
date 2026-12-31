import type { HywayWrittenFile } from "hyway/core";
import { workspace } from "vscode";
import { findHywayDocument } from "./findHywayDocument.ts";

/** The hyway files of the project at `root` whose text in VS Code is not saved. */
export function getUnsavedFiles(root: string): HywayWrittenFile[] {
  return workspace.textDocuments
    .filter(({ languageId, uri, isDirty }) => {
      return isDirty && languageId === "hyway" && uri.scheme === "file";
    })
    .flatMap((document) => {
      const place = findHywayDocument(document.uri.fsPath);
      return place?.root === root ? [{ path: place.path, text: document.getText() }] : [];
    });
}
