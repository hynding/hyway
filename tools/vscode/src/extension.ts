import {
  type DocumentSelector,
  type ExtensionContext,
  languages,
  type TextDocument,
  type Uri,
  window,
  workspace,
} from "vscode";
import { createCompletionProvider } from "./features/createCompletionProvider.ts";
import { createFormattingProvider } from "./features/createFormattingProvider.ts";
import { createOutlineProvider } from "./features/createOutlineProvider.ts";
import { ProblemReports } from "./features/ProblemReports.ts";
import { findHywayDocument } from "./project/findHywayDocument.ts";
import { Toolchain } from "./toolchain/Toolchain.ts";

const LANGUAGE = "hyway";
const HYWAY_FILES: DocumentSelector = { language: LANGUAGE, scheme: "file" };
/** What a game is written from: hyway files, and the maps of the languages. */
const SOURCES = "**/{*.hyway,languages/hyway/maps/*.yaml}";

/** Reports on the game a file is in, or on every known one of its project when they share it. */
const refreshAt = (reports: ProblemReports, { fsPath }: Uri): void => {
  const place = findHywayDocument(fsPath);
  if (place === null) return;
  if (place.folder === null) reports.refreshProject(place.root);
  else reports.refresh(place);
};

/** Reports on every open hyway file, and again whenever one changes, here or on disk. */
const watchFiles = (reports: ProblemReports, { subscriptions }: ExtensionContext): void => {
  const refresh = ({ languageId, uri }: TextDocument): void => {
    if (languageId === LANGUAGE && uri.scheme === "file") refreshAt(reports, uri);
  };
  const watcher = workspace.createFileSystemWatcher(SOURCES);
  const refreshUri = (uri: Uri): void => {
    refreshAt(reports, uri);
  };
  workspace.textDocuments.forEach(refresh);
  subscriptions.push(
    workspace.onDidOpenTextDocument(refresh),
    workspace.onDidChangeTextDocument(({ document }) => {
      refresh(document);
    }),
    // A file closed without saving is again as it is on disk.
    workspace.onDidCloseTextDocument(refresh),
    watcher,
    watcher.onDidCreate(refreshUri),
    watcher.onDidChange(refreshUri),
    watcher.onDidDelete(refreshUri),
  );
};

/** VS Code calls this when the first hyway file is opened. */
export function activate(context: ExtensionContext): void {
  const log = window.createOutputChannel("hyway", { log: true });
  const toolchain = new Toolchain(context.asAbsolutePath("dist/worker.cjs"));
  const marks = languages.createDiagnosticCollection(LANGUAGE);
  const reports = new ProblemReports({ toolchain, marks, log });
  context.subscriptions.push(
    log,
    toolchain,
    marks,
    reports,
    languages.registerCompletionItemProvider(
      HYWAY_FILES,
      createCompletionProvider(reports),
      " ",
      "*",
    ),
    languages.registerDocumentFormattingEditProvider(
      HYWAY_FILES,
      createFormattingProvider(toolchain, log),
    ),
    languages.registerDocumentSymbolProvider(HYWAY_FILES, createOutlineProvider()),
  );
  watchFiles(reports, context);
}
