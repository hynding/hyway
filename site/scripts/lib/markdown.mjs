import { Marked } from "marked";
import { posix } from "node:path";
import { esc, slug, sourceUrl, treeUrl } from "./util.mjs";

/** Render Markdown; relative links/images resolve to GitHub, relative to `fromDir` (repo-relative). */
export function renderMarkdown(source, fromDir = "") {
  const external = /^([a-z][a-z0-9+.-]*:|#|\/\/)/i;
  const resolveRepo = (href) => posix.normalize(posix.join(fromDir, href));
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const plain = tokens.map((t) => t.raw ?? "").join("");
        return `<h${depth} id="${slug(plain)}">${text}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const target = external.test(href)
          ? href
          : href.endsWith("/")
            ? treeUrl(resolveRepo(href))
            : sourceUrl(resolveRepo(href));
        return `<a href="${esc(target)}"${title ? ` title="${esc(title)}"` : ""}>${text}</a>`;
      },
      image({ href, title, text }) {
        const target = external.test(href) ? href : `${sourceUrl(resolveRepo(href))}?raw=true`;
        return `<img src="${esc(target)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ""} loading="lazy">`;
      },
    },
  });
  return marked.parse(source);
}

export function stripFrontMatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { meta: {}, body: source };
  const meta = {};
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2];
  }
  return { meta, body: source.slice(match[0].length) };
}
