import { assertWithinMaxMajor } from "./assertWithinMaxMajor.mjs";
import { bumpVersion } from "./bumpVersion.mjs";
import { capBumpLevel } from "./capBumpLevel.mjs";
import { compareVersions } from "./compareVersions.mjs";

/**
 * The version to release, or null when nothing needs releasing.
 * - current: the version in the package's manifest
 * - released: the version of the package's latest release tag, or null before the first release
 * - level: the bump the commits since that tag ask for (see getBumpLevel)
 * - maxMajor: the package's highest allowed major version, or null for no cap (see capBumpLevel)
 */
export function getNextVersion({ current, released, level, maxMajor = null }) {
  assertWithinMaxMajor(current, maxMajor);
  // The first release just tags whatever the manifest says.
  if (released === null) return current;
  // Someone raised the version by hand: respect it instead of bumping again.
  if (compareVersions(current, released) > 0) return current;
  if (level === null) return null;
  return bumpVersion(released, capBumpLevel({ released, level, maxMajor }));
}
