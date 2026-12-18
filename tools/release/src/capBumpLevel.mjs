import { parseVersion } from "./parseVersion.mjs";

/**
 * The bump level to apply under a package's maxMajor: a major bump that would pass it becomes a minor one.
 * maxMajor is null when the package has no cap.
 */
export function capBumpLevel({ released, level, maxMajor }) {
  if (level !== "major" || maxMajor === null) return level;
  const [major] = parseVersion(released);
  return major < maxMajor ? level : "minor";
}
