import { parseCommitMessage } from "./parseCommitMessage.mjs";

/** Conventional-commit types that never cause a release on their own. */
const NO_RELEASE_TYPES = new Set(["build", "chore", "ci", "docs", "style", "test", "tests"]);
const MINOR_TYPES = new Set(["feat"]);

/**
 * The semver bump one commit message asks for: "major", "minor", "patch", or null for no release.
 * Messages that do not follow conventional commits count as a patch, so free-form messages still release.
 */
export function getCommitBumpLevel(message) {
  const { type, isBreaking } = parseCommitMessage(message);
  if (isBreaking) return "major";
  if (MINOR_TYPES.has(type)) return "minor";
  if (NO_RELEASE_TYPES.has(type)) return null;
  return "patch";
}
