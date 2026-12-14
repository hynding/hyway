import { parseVersion } from "./parseVersion.mjs";

/** Negative when a is older than b, positive when newer, 0 when equal. */
export function compareVersions(a, b) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  const index = left.findIndex((part, i) => part !== right[i]);
  return index === -1 ? 0 : left[index] - right[index];
}
