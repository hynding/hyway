import {
  type DocumentFormattingEditProvider,
  type LogOutputChannel,
  Range,
  TextEdit,
} from "vscode";
import { findHywayDocument } from "../project/findHywayDocument.ts";
import { getText } from "../project/getText.ts";
import { getUnsavedFiles } from "../project/getUnsavedFiles.ts";
import type { Toolchain } from "../toolchain/Toolchain.ts";

/** Lays a file out as `hyway format` does; one that cannot be read stays as it is, and the log says why. */
export const createFormattingProvider = (
  toolchain: Toolchain,
  log: LogOutputChannel,
): DocumentFormattingEditProvider => ({
  async provideDocumentFormattingEdits(document) {
    const place = findHywayDocument(document.uri.fsPath);
    if (place === null) return [];
    const { root, folder, path } = place;
    const own = getText(document.getText());
    const others = getUnsavedFiles(root).filter((file) => file.path !== path);
    const unsaved = [...others, { path, text: own }];
    try {
      const text = await toolchain.ask("format", { root, folder, unsaved, path });
      if (text === own) return [];
      const end = document.lineAt(document.lineCount - 1).range.end;
      return [TextEdit.replace(new Range(0, 0, end.line, end.character), text)];
    } catch (error) {
      log.warn(`cannot format ${path}: ${error instanceof Error ? error.message : "failed"}`);
      return [];
    }
  },
});
