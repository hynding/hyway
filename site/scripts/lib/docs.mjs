import { join } from "node:path";
import { badge, breadcrumbs, pageHeader } from "./layout.mjs";
import { renderMarkdown, stripFrontMatter } from "./markdown.mjs";
import { esc, read, repoRoot, sourceUrl, url, walk, repoRel } from "./util.mjs";
import { dirname } from "node:path";

/** Markdown documents published under /docs/: README, games README, the hyway language and the skills. */
export function collectDocs() {
  const docs = [
    { id: "readme", file: "README.md", group: "Project" },
    { id: "games", file: "games/README.md", group: "Games" },
    { id: "typescript", file: "languages/typescript/README.md", group: "Languages" },
    { id: "hyway-guide", file: "docs/hyway/guide.md", group: "Hyway" },
    { id: "hyway-grammar", file: "docs/hyway/grammar.md", group: "Hyway" },
    { id: "hyway-optimization", file: "docs/hyway/optimization.md", group: "Hyway" },
    { id: "hyway-wrappings", file: "languages/hyway/README.md", group: "Hyway" },
    { id: "skills", file: "skills/README.md", group: "Skills" },
    ...walk(join(repoRoot, "skills"), (f) => f.endsWith("SKILL.md")).map((f) => {
      const file = repoRel(f);
      return { id: file.split("/")[1], file, group: "Skills" };
    }),
  ];
  return docs.map((d) => {
    const { meta, body } = stripFrontMatter(read(join(repoRoot, d.file)));
    const heading = body.match(/^#\s+(.+)$/m)?.[1];
    return {
      ...d,
      title: heading ?? meta.name ?? d.id,
      summary:
        meta.description ??
        body
          .replace(/^#.*$/gm, "")
          .trim()
          .split(/\n\s*\n/)[0]
          ?.replace(/[`*_>]/g, "")
          .slice(0, 200) ??
        "",
      html: renderMarkdown(body, dirname(d.file) === "." ? "" : dirname(d.file)),
    };
  });
}

export function docsIndexPage(docs) {
  const groups = [...new Set(docs.map((d) => d.group))];
  const body = `
${pageHeader({ eyebrow: "Docs", title: "Documentation", lead: "Rendered straight from the Markdown files in the repository." })}
${groups
  .map(
    (g) =>
      `<section aria-labelledby="g-${g}"><h2 id="g-${g}">${esc(g)}</h2><ul class="grid">${docs
        .filter((d) => d.group === g)
        .map(
          (d) =>
            `<li><a class="card" href="${url(`docs/${d.id}/`)}"><h3>${esc(d.title)}</h3><p>${esc(d.summary)}</p><div class="card__meta">${badge(d.file)}</div></a></li>`,
        )
        .join("")}</ul></section>`,
  )
  .join("")}`;
  return { title: "Docs", description: "Documentation for hyway.", active: "docs", body };
}

export function docPage(doc) {
  const body = `
${breadcrumbs([{ label: "Docs", href: url("docs/") }, { label: doc.title }])}
<article class="prose">${doc.html}</article>
<p><a href="${sourceUrl(doc.file)}">Edit or view <code>${esc(doc.file)}</code> on GitHub</a></p>`;
  return { title: doc.title, description: doc.summary, active: "docs", body };
}
