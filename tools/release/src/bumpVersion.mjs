import { parseVersion } from "./parseVersion.mjs";

/** The version after a "major", "minor" or "patch" bump; lower parts reset to 0. */
export function bumpVersion(version, level) {
  const [major, minor, patch] = parseVersion(version);
  if (level === "major") return `${major + 1}.0.0`;
  if (level === "minor") return `${major}.${minor + 1}.0`;
  if (level === "patch") return `${major}.${minor}.${patch + 1}`;
  throw new RangeError(`Expected a bump level of major, minor or patch, got "${level}"`);
}
