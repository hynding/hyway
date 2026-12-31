import { createRequire } from "node:module";

/** What VS Code gives an extension, which only `require` finds. */
export const vscode = createRequire(import.meta.url)("vscode");
