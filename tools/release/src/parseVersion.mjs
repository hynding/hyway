const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/** Split a "major.minor.patch" version into numbers. Throws a TypeError for anything else. */
export function parseVersion(version) {
  const match = String(version).match(SEMVER);
  if (!match) throw new TypeError(`Expected a major.minor.patch version, got "${version}"`);
  return match.slice(1).map(Number);
}
