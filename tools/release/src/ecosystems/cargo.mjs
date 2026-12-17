const PACKAGE_SECTION = "[package]";
const SECTION_HEADER = /^\s*\[/;
const VERSION_LINE = /^(\s*version\s*=\s*")([^"]+)(".*)$/;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Index of the `version = "..."` line inside [package], or -1. */
function findPackageVersionLine(lines) {
  let inPackage = false;
  for (const [index, line] of lines.entries()) {
    if (SECTION_HEADER.test(line)) inPackage = line.trim() === PACKAGE_SECTION;
    else if (inPackage && VERSION_LINE.test(line)) return index;
  }
  return -1;
}

function requirePackageVersionLine(lines) {
  const index = findPackageVersionLine(lines);
  if (index === -1) throw new TypeError("Cargo.toml has no version in its [package] section");
  return index;
}

/** Versioning rules for Rust crates: Cargo.toml plus every Cargo.lock that uses the crate by path. */
export const cargo = {
  manifest: "Cargo.toml",
  lockfile: "Cargo.lock",

  /** The [package] version of a Cargo.toml. */
  readVersion(manifestText) {
    const lines = manifestText.split("\n");
    return lines[requirePackageVersionLine(lines)].match(VERSION_LINE)[2];
  },

  /** Cargo.toml text with its [package] version replaced; everything else is left as written. */
  writeVersion(manifestText, version) {
    const lines = manifestText.split("\n");
    const index = requirePackageVersionLine(lines);
    lines[index] = lines[index].replace(VERSION_LINE, `$1${version}$3`);
    return lines.join("\n");
  },

  /** Cargo.lock text with the crate's version updated. Registry copies (with a `source`) are left alone. */
  updateLockfile(lockText, { name, version }) {
    const pathEntry = new RegExp(
      `(\\[\\[package\\]\\]\\nname = "${escapeRegExp(name)}"\\nversion = ")[^"]+("\\n)(?!source = )`,
      "g",
    );
    return lockText.replace(pathEntry, `$1${version}$2`);
  },
};
