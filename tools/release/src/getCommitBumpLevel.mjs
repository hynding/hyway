/** Conventional-commit types that never cause a release on their own. */
const NO_RELEASE_TYPES = new Set(["build", "chore", "ci", "docs", "style", "test", "tests"]);
const MINOR_TYPES = new Set(["feat"]);
const CONVENTIONAL_HEADER = /^(\w+)(?:\([^)]*\))?(!)?:\s/;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE:/m;

/**
 * The semver bump one commit message asks for: "major", "minor", "patch", or null for no release.
 * Messages that do not follow conventional commits count as a patch, so free-form messages still release.
 */
export function getCommitBumpLevel(message) {
  const header = message.trim().split("\n")[0];
  const match = header.match(CONVENTIONAL_HEADER);
  if (!match) return "patch";
  const [, rawType, bang] = match;
  if (bang || BREAKING_FOOTER.test(message)) return "major";
  const type = rawType.toLowerCase();
  if (MINOR_TYPES.has(type)) return "minor";
  if (NO_RELEASE_TYPES.has(type)) return null;
  return "patch";
}
