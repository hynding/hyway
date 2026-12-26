import { getHywayCommandResult } from "./getHywayCommandResult.js";

const WORDS_START = 2;

void getHywayCommandResult(process.argv.slice(WORDS_START), process.cwd()).then(
  ({ lines, exitCode }) => {
    process.stdout.write(`${lines.join("\n")}\n`);
    process.exitCode = exitCode;
  },
);
