import { parseVersion } from "./parseVersion.mjs";

/**
 * The highest-versioned release tag at or below maxMajor, or null.
 * Tags above the cap (released before the cap was set) are ignored, so the next release continues from the capped line.
 * - tags: the package's release tags, highest version first
 * - maxMajor: the package's highest allowed major version, or null for no cap
 */
export function getLatestTag({ tags, prefix, maxMajor }) {
  const isWithinCap = (tag) =>
    maxMajor === null || parseVersion(tag.slice(prefix.length))[0] <= maxMajor;
  return tags.find(isWithinCap) ?? null;
}
