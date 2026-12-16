import { execFileSync } from "node:child_process";

// NUL can't appear in a commit message; git prints it for %x00 (arguments themselves can't hold NUL).
const COMMIT_SEPARATOR = "\u0000";
const GIT_COMMIT_SEPARATOR = "%x00";

const splitLines = (text) => text.split("\n").filter(Boolean);

/** Read-only git queries the release tool needs, run in the repository at cwd. */
export function createGitReader(cwd) {
  const git = (args) => execFileSync("git", args, { cwd, encoding: "utf8" });
  return {
    /** The highest-versioned tag starting with prefix, or null. */
    getLatestTag(prefix) {
      return splitLines(git(["tag", "--list", `${prefix}*`, "--sort=-v:refname"]))[0] ?? null;
    },

    /** Full messages of the non-merge commits after tag that touch any of paths. */
    getCommitMessagesSince(tag, paths) {
      const log = git([
        "log",
        "--no-merges",
        `--format=%B${GIT_COMMIT_SEPARATOR}`,
        `${tag}..HEAD`,
        "--",
        ...paths,
      ]);
      return log
        .split(COMMIT_SEPARATOR)
        .map((message) => message.trim())
        .filter(Boolean);
    },

    /** Repo-relative paths of tracked files with the given file name. */
    listTrackedFiles(fileName) {
      return splitLines(git(["ls-files", `:(glob)**/${fileName}`]));
    },
  };
}
