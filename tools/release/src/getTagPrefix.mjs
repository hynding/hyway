/** The release tag prefix for a package, `<name>@v`, so tags read like `hyway@v1.2.0`. */
export function getTagPrefix(name) {
  return `${name}@v`;
}
