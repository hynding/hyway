import { execFile } from "child_process";
import { extname } from "path";
import type { HywaySettings } from "../../core/hyway/HywaySettings.js";
import type { HywayWrittenFile } from "../../core/hyway/HywayWrittenFile.js";

const FILE_MARK = "{file}";

/** What `command` gives back for the file's text, run in the folder `root` with no shell. */
const getCommandOutput = (
  file: HywayWrittenFile,
  command: string,
  root: string,
): Promise<string> => {
  const [program = "", ...inputs] = command
    .split(" ")
    .map((word) => word.replace(FILE_MARK, file.path));
  return new Promise((resolve, reject) => {
    const child = execFile(program, inputs, { cwd: root }, (error, output, complaint) => {
      if (error === null) {
        resolve(output);
        return;
      }
      const reason = complaint.trim() === "" ? error.message : complaint.trim();
      reject(new RangeError(`cannot lay out ${file.path} with "${command}": ${reason}`));
    });
    // A formatter that ends before it has read everything closes its input; how it ended says why.
    child.stdin?.on("error", () => undefined);
    child.stdin?.end(file.text);
  });
};

/**
 * A written-out file as the project's formatter for its ending lays it out, or as it is when
 * `settings` name none. Rejects with a RangeError that holds the formatter's own words when
 * it fails or cannot be started.
 */
export async function getLaidOutFile(
  file: HywayWrittenFile,
  settings: HywaySettings,
  root: string,
): Promise<HywayWrittenFile> {
  const command = settings.formatters[extname(file.path).slice(1)];
  if (command === undefined) return file;
  return { path: file.path, text: await getCommandOutput(file, command, root) };
}
