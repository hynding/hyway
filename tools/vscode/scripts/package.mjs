// Packs the built extension into hyway.vsix, the file VS Code installs, under the version of the
// hyway library whose toolchain it holds. Usage: npm run package
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createVSIX } from "@vscode/vsce";

const extensionRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const library = resolve(extensionRoot, "../../languages/typescript/package.json");
const { version } = JSON.parse(readFileSync(library, "utf8"));

await createVSIX({
  cwd: extensionRoot,
  packagePath: resolve(extensionRoot, "hyway.vsix"),
  version,
  updatePackageJson: false,
  gitTagVersion: false,
  // esbuild has put what the extension needs into its scripts.
  dependencies: false,
});
