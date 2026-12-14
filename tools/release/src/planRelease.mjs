import { getBumpLevel } from "./getBumpLevel.mjs";
import { getNextVersion } from "./getNextVersion.mjs";
import { getTagPrefix } from "./getTagPrefix.mjs";

/**
 * Decide whether one package needs a release and at which version.
 * Returns { name, version, tag, bumped } or null. bumped is true when the manifest has to be rewritten.
 * - latestTag: the package's newest release tag, or null before its first release
 * - messages: commit messages since latestTag that touch the package
 */
export function planRelease({ name, current, latestTag, messages }) {
  const prefix = getTagPrefix(name);
  const released = latestTag === null ? null : latestTag.slice(prefix.length);
  const version = getNextVersion({ current, released, level: getBumpLevel(messages) });
  if (version === null || version === released) return null;
  return { name, version, tag: `${prefix}${version}`, bumped: version !== current };
}
