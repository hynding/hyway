// What VS Code runs in its extension host: the scenarios tagged @vscode, beside the installed
// extension. What cucumber says goes to the file that scripts/test.mjs names, which prints it.
const { createWriteStream } = require("node:fs");
const { join } = require("node:path");

const cwd = join(__dirname, "..");

exports.run = async () => {
  const { loadConfiguration, runCucumber } = await import("@cucumber/cucumber/api");
  const stdout = createWriteStream(process.env.HYWAY_SCENARIOS_REPORT);
  const environment = { cwd, stdout, stderr: stdout, env: process.env };
  const { runConfiguration } = await loadConfiguration({ file: "cucumber.yaml" }, environment);
  const { success } = await runCucumber(runConfiguration, environment);
  await new Promise((resolve) => stdout.end(resolve));
  if (!success) throw new Error("not every scenario holds");
};
