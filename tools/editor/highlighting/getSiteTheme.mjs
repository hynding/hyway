/**
 * The theme code is coloured with on the site: it names a token's kind instead of its colour, which
 * the `.code-<kind>` rules of site/assets/site.css give. `createCssVariablesTheme` is Shiki's own,
 * handed in because the site and the editor each install theirs.
 *
 * @param {typeof import("shiki/core").createCssVariablesTheme} createCssVariablesTheme
 */
export function getSiteTheme(createCssVariablesTheme) {
  const theme = createCssVariablesTheme({ name: "hyway-site" });
  theme.tokenColors?.push(
    {
      scope: "variable.name.introduced.hyway",
      settings: { foreground: "var(--shiki-token-introduced)" },
    },
    { scope: "entity.name.type.hyway", settings: { foreground: "var(--shiki-token-type)" } },
  );
  return theme;
}
