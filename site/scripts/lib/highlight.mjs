import { createCssVariablesTheme, createHighlighter } from "shiki";
import { getSiteTheme } from "../../../tools/editor/highlighting/getSiteTheme.mjs";
import { getTokenKind } from "../../../tools/editor/highlighting/getTokenKind.mjs";
import { hywayGrammar } from "../../../tools/editor/highlighting/hywayGrammar.mjs";
import { esc } from "./util.mjs";

const theme = getSiteTheme(createCssVariablesTheme);

const highlighter = await createHighlighter({
  themes: [theme],
  langs: ["typescript", "rust", "gherkin", hywayGrammar],
});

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
