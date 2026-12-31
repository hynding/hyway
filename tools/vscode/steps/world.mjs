import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { After, setDefaultTimeout, setWorldConstructor } from "@cucumber/cucumber";
import { vscode } from "./vscode.mjs";

const TIMEOUT = 60_000;

setDefaultTimeout(TIMEOUT);

/** A window of VS Code over a copy of the project, with one hyway file open. */
class VsCodeWorld {
  root = vscode.workspace.workspaceFolders[0].uri.fsPath;
  /** The texts of the files a scenario changed on disk, as they were. */
  originals = new Map();

  get editor() {
    return vscode.window.activeTextEditor;
  }

  async open(path) {
    const uri = vscode.Uri.file(join(this.root, path));
    await vscode.window.showTextDocument(uri, { preview: false });
  }

  changeOnDisk(path, change) {
    const file = join(this.root, path);
    const text = readFileSync(file, "utf8");
    if (!this.originals.has(file)) this.originals.set(file, text);
    writeFileSync(file, change(text));
  }
}

setWorldConstructor(VsCodeWorld);

After(async function () {
  for (const [file, text] of this.originals) writeFileSync(file, text);
  for (const document of vscode.workspace.textDocuments.filter(({ isDirty }) => isDirty)) {
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("workbench.action.files.revert");
  }
  await vscode.commands.executeCommand("workbench.action.closeAllEditors");
});
