import { createCssVariablesTheme, createHighlighter } from "shiki";
import { hywayGrammar } from "./hyway-grammar.mjs";
import { esc } from "./util.mjs";

/** The theme names a token's kind instead of its colour; `.code-<kind>` in assets/site.css colours it. */
const theme = createCssVariablesTheme({ name: "hyway-site" });
theme.tokenColors?.push(
  {
    scope: "variable.name.introduced.hyway",
    settings: { foreground: "var(--shiki-token-introduced)" },
  },
  { scope: "entity.name.type.hyway", settings: { foreground: "var(--shiki-token-type)" } },
);

const highlighter = await createHighlighter({
  themes: [theme],
  langs: ["typescript", "rust", "gherkin", hywayGrammar],
});

/** What a token is (`keyword`, `string-expression`), or null for plain text and punctuation. */
function getTokenKind({ color }) {
  const kind = color?.match(/^var\(--shiki-token-([a-z-]+)\)$/)?.[1] ?? null;
  return kind === "punctuation" ? null : kind;
}

function tokenHtml(token) {
  const kind = getTokenKind(token);
  const [, space, text] = token.content.match(/^(\s*)([\s\S]*)$/);
  return kind === null || text === ""
    ? esc(token.content)
    : `${space}<span class="code-${kind}">${esc(text)}</span>`;
}

/** `code` as HTML whose words carry the class of what they are. */
export const highlight = (code, language) =>
  highlighter
    .codeToTokensBase(code.trimEnd(), { lang: language, theme: theme.name })
    .map((line) => line.map(tokenHtml).join(""))
    .join("\n");
