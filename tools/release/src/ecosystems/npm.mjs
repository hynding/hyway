import { posix } from "node:path";

const JSON_INDENT = 2;
const ROOT_PACKAGE_KEY = "";

const stringify = (value) => JSON.stringify(value, null, JSON_INDENT) + "\n";

/** Versioning rules for npm packages: package.json plus every package-lock.json that links the package. */
export const npm = {
  manifest: "package.json",
  lockfile: "package-lock.json",

  /** The "version" field of a package.json. */
  readVersion(manifestText) {
    return JSON.parse(manifestText).version;
  },

  /** package.json text with its "version" field replaced. */
  writeVersion(manifestText, version) {
    return stringify({ ...JSON.parse(manifestText), version });
  },

  /**
   * package-lock.json text with the package's own version updated wherever the lock points at its folder.
   * lockDir and packageDir are repo-relative posix paths.
   */
  updateLockfile(lockText, { lockDir, packageDir, version }) {
    const lock = JSON.parse(lockText);
    if (lockDir === packageDir) lock.version = version;
    for (const [key, entry] of Object.entries(lock.packages ?? {})) {
      const target = key === ROOT_PACKAGE_KEY ? lockDir : posix.join(lockDir, key);
      if (target === packageDir && entry.version !== undefined) entry.version = version;
    }
    return stringify(lock);
  },
};
