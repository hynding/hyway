import { cargo } from "./cargo.mjs";
import { npm } from "./npm.mjs";

/**
 * Every ecosystem the release tool can version, keyed by the "ecosystem" value in packages.json.
 * To support a new language, add a module with manifest, lockfile, readVersion, writeVersion and updateLockfile.
 */
export const ecosystems = { cargo, npm };
