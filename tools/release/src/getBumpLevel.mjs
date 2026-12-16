import { getCommitBumpLevel } from "./getCommitBumpLevel.mjs";

const LEVEL_ORDER = [null, "patch", "minor", "major"];

/** The largest bump any of the commit messages asks for, or null when none of them needs a release. */
export function getBumpLevel(messages) {
  return messages
    .map(getCommitBumpLevel)
    .reduce(
      (highest, level) =>
        LEVEL_ORDER.indexOf(level) > LEVEL_ORDER.indexOf(highest) ? level : highest,
      null,
    );
}
