const SECTION_START = /^## /m;
const getHeading = (section) => section.split("\n")[0];
const getVersionStart = (heading) => heading.slice(0, heading.indexOf(" (") + 1);

/**
 * Changelog text with a section put above the newest one; everything already there is left as written.
 * A version that already has a section, for example one written by hand, keeps it.
 */
export function addChangelogSection(changelog, section) {
  const versionStart = getVersionStart(getHeading(section));
  if (changelog.split("\n").some((line) => `${line} `.startsWith(versionStart))) return changelog;
  const start = changelog.search(SECTION_START);
  if (start === -1) return `${changelog.trimEnd()}\n\n${section}\n`;
  return `${changelog.slice(0, start)}${section}\n\n${changelog.slice(start)}`;
}
