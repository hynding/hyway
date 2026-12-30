import type { GrammarState, LanguageRegistration, ThemedToken } from "shiki/core";
import { createCssVariablesTheme, createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { getSiteTheme } from "../../highlighting/getSiteTheme.mjs";
import { getTokenKind } from "../../highlighting/getTokenKind.mjs";
import { hywayGrammar } from "../../highlighting/hywayGrammar.mjs";

/** A part of a line, and what it is (`keyword`), or null for plain text. */
export interface CodePart {
  readonly text: string;
  readonly kind: string | null;
}

/** A line's parts, and what it leaves open for the next one. */
interface ReadLine {
  readonly parts: readonly CodePart[];
  readonly next: GrammarState | undefined;
}

export interface Highlighter {
  /** The parts of each line of a hyway file. Lines that were asked for before are looked up. */
  readonly getHywayLines: (lines: readonly string[]) => (readonly CodePart[])[];
  /** The parts of each line of code in the language of a file ending; plain for one it does not know. */
  readonly getCodeLines: (code: string, ending: string) => Promise<(readonly CodePart[])[]>;
}

type Load = () => Promise<{ default: LanguageRegistration[] }>;

const HYWAY = "hyway";
const LANGUAGES: Readonly<Record<string, { name: string; load: Load }>> = {
  ts: { name: "typescript", load: () => import("shiki/langs/typescript.mjs") },
  rs: { name: "rust", load: () => import("shiki/langs/rust.mjs") },
  feature: { name: "gherkin", load: () => import("shiki/langs/gherkin.mjs") },
  css: { name: "css", load: () => import("shiki/langs/css.mjs") },
  html: { name: "html", load: () => import("shiki/langs/html.mjs") },
  svg: { name: "xml", load: () => import("shiki/langs/xml.mjs") },
  yaml: { name: "yaml", load: () => import("shiki/langs/yaml.mjs") },
};
/** Past this many lines remembered, they are forgotten: most are half-written ones. */
const MAX_REMEMBERED = 5000;

const getParts = (tokens: readonly ThemedToken[]): CodePart[] =>
  tokens.map((token) => ({ text: token.content, kind: getTokenKind(token) }));

/** Loads what colours code, with hyway's grammar; another language's comes when it is first shown. */
export async function loadHighlighter(): Promise<Highlighter> {
  const siteTheme = getSiteTheme(createCssVariablesTheme);
  const core = await createHighlighterCore({
    themes: [siteTheme],
    langs: [hywayGrammar],
    engine: createJavaScriptRegexEngine(),
  });
  const theme = siteTheme.name ?? "";
  const remembered = new Map<string, ReadLine>();

  const readLine = (line: string, before: GrammarState | undefined): ReadLine => {
    const key = `${before?.getScopes()?.join(" ") ?? ""}\n${line}`;
    const known = remembered.get(key);
    if (known !== undefined) return known;
    const started = before === undefined ? {} : { grammarState: before };
    const tokens = core.codeToTokensBase(line, { lang: HYWAY, theme, ...started });
    const read = { parts: getParts(tokens.flat()), next: core.getLastGrammarState(tokens) };
    if (remembered.size > MAX_REMEMBERED) remembered.clear();
    remembered.set(key, read);
    return read;
  };

  return {
    getHywayLines: (lines) => {
      let state: GrammarState | undefined;
      return lines.map((line) => {
        const { parts, next } = readLine(line, state);
        state = next;
        return parts;
      });
    },
    getCodeLines: async (code, ending) => {
      const language = LANGUAGES[ending];
      if (language === undefined) return code.split("\n").map((text) => [{ text, kind: null }]);
      await core.loadLanguage(language.load());
      return core.codeToTokensBase(code, { lang: language.name, theme }).map(getParts);
    },
  };
}
