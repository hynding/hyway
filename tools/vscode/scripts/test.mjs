// Runs the scenarios tagged @vscode in a VS Code of their own, with hyway.vsix installed in it.
// Usage: npm test, once `npm run package` has made that file. VSCODE_VERSION picks another VS Code
// than the newest. Without a display, run it under xvfb-run.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  downloadAndUnzipVSCode,
  resolveCliArgsFromVSCodeExecutablePath,
  runTests,
} from "@vscode/test-electron";
import { copyProject } from "./copyProject.mjs";

const extensionRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const steps = join(extensionRoot, "steps");
const project = copyProject(resolve(extensionRoot, "../.."));
const report = join(project, "scenarios.txt");

const vscodeExecutablePath = await downloadAndUnzipVSCode(process.env.VSCODE_VERSION ?? "stable");
const [command, ...options] = resolveCliArgsFromVSCodeExecutablePath(vscodeExecutablePath);
const installed = spawnSync(
  command,
  [...options, "--install-extension", join(extensionRoot, "hyway.vsix"), "--force"],
  { stdio: "inherit", shell: process.platform === "win32" },
);
if (installed.status !== 0) throw new Error("VS Code did not install hyway.vsix");

try {
  await runTests({
    vscodeExecutablePath,
    extensionDevelopmentPath: steps,
    extensionTestsPath: join(steps, "run.cjs"),
    extensionTestsEnv: { HYWAY_SCENARIOS_REPORT: report },
    launchArgs: [project, "--disable-workspace-trust", "--skip-welcome", ...options],
  });
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (existsSync(report)) console.log(readFileSync(report, "utf8"));
  rmSync(project, { recursive: true, force: true });
}
