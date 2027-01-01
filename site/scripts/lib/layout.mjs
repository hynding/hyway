import { TOOLS } from "./TOOLS.mjs";
import { BASE, REPO_URL, esc, url } from "./util.mjs";

const NAV = [
  { id: "features", label: "Features", href: "features/" },
  { id: "languages", label: "Languages", href: "languages/" },
  { id: "games", label: "Games", href: "games/" },
  ...TOOLS.map(({ id, title }) => ({ id, label: title, href: `${id}/` })),
  { id: "docs", label: "Docs", href: "docs/" },
];

const themeBootstrap = `try{var t=localStorage.getItem("hyway-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

/** A page of the site. `width` is `wide` or `full` for one that needs more room; `head` adds to its head. */
export function page({ title, description, active = "", body, width = "", head = "" }) {
  const full = title === "hyway" ? "hyway" : `${title} · hyway`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description ?? "A dependency-free monorepo of common functionality: features, games and languages.")}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:type" content="website">
<link rel="icon" href="${url("favicon.svg")}" type="image/svg+xml">
<link rel="stylesheet" href="${url("assets/site.css")}">
<script>${themeBootstrap}</script>
<script src="${url("assets/site.js")}" defer></script>
${head}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container site-header__inner">
    <a class="brand" href="${url()}"><span class="brand__mark" aria-hidden="true">h</span>hyway</a>
    <nav aria-label="Primary">
      <ul class="nav">
${NAV.map((n) => `        <li><a href="${url(n.href)}"${n.id === active ? ' aria-current="page"' : ""}>${n.label}</a></li>`).join("\n")}
      </ul>
    </nav>
    <div class="site-header__actions">
      <button class="icon-button" type="button" data-theme-toggle aria-label="Toggle colour theme"><span aria-hidden="true">◐</span></button>
      <a class="button button--ghost" href="${REPO_URL}">GitHub</a>
    </div>
  </div>
</header>
<main id="main" class="container${width ? ` container--${width}` : ""}">
${body}
</main>
<footer class="site-footer">
  <div class="container site-footer__inner">
    <p>Generated from the code, <code>.feature</code> files and Markdown in <a href="${REPO_URL}">hynding/hyway</a>.</p>
    <p><small>Built ${new Date().toISOString().slice(0, 10)}</small></p>
  </div>
</footer>
</body>
</html>
`;
}

export const pageHeader = ({ eyebrow, title, lead, actions = "" }) => `
<header class="page-header">
  ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ""}
  <h1>${esc(title)}</h1>
  ${lead ? `<p class="lead">${lead}</p>` : ""}
  ${actions ? `<div class="page-header__actions">${actions}</div>` : ""}
</header>`;

export const breadcrumbs = (items) =>
  `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items
    .map((i, n) =>
      i.href && n < items.length - 1
        ? `<li><a href="${i.href}">${esc(i.label)}</a></li>`
        : `<li aria-current="page">${esc(i.label)}</li>`,
    )
    .join("")}</ol></nav>`;

export const badge = (text, tone = "neutral") =>
  `<span class="badge badge--${tone}">${esc(text)}</span>`;

export { BASE };
