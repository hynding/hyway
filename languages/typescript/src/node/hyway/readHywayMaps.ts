import { existsSync, readFileSync } from "fs";
import { join } from "path";
import type { HywaySources } from "../../core/hyway/HywaySources.js";

const MAPS = "languages/hyway/maps";

/** The text of each language's map in the project at `root`. Throws a RangeError when one is not there. */
export function readHywayMaps(root: string): HywaySources["maps"] {
  const read = (language: string): string => {
    const file = `${MAPS}/${language}.yaml`;
    if (!existsSync(join(root, file))) throw new RangeError(`no ${file}`);
    return readFileSync(join(root, file), "utf8");
  };
  return { typescript: read("typescript"), rust: read("rust") };
}
