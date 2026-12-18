import { parseVersion } from "./parseVersion.mjs";

/** Throws a RangeError when version's major is above maxMajor; maxMajor null means no cap. */
export function assertWithinMaxMajor(version, maxMajor) {
  if (maxMajor === null) return;
  const [major] = parseVersion(version);
  if (major > maxMajor)
    throw new RangeError(
      `Version ${version} is above the maximum major version ${maxMajor}; raise maxMajor in packages.json to release it`,
    );
}
