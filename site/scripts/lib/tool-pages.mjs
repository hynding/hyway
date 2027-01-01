import { cpSync } from "node:fs";
import { join } from "node:path";
import { distDir, exists, read, repoRoot, url } from "./util.mjs";

/** What only a tool's own index.html, for local use, needs. */
const LOCAL_FILES = ["index.html", "page.html", "site.css"];

/** What `npm run build` in tools/<id> makes: page.html, main.js, <id>.css and what they load. */
const getToolDist = (id) => join(repoRoot, "tools", id, "dist");
const isBuilt = (id) => exists(join(getToolDist(id), "page.html"));

/** The page of a tool inside the site's layout, or one that says it was not built. */
export const toolPage = ({ id, title, description }) => ({
  title,
  description,
  active: id,
  width: "full",
  head: isBuilt(id)
    ? `<link rel="stylesheet" href="${url(`${id}/${id}.css`)}">
<script type="module" src="${url(`${id}/main.js`)}"></script>`
    : "",
  body: isBuilt(id)
    ? read(join(getToolDist(id), "page.html"))
    : `<h1>${title}</h1><p>This page has not been built in this deployment. See <code>tools/${id}/README.md</code>.</p>`,
});

/** Copies the scripts, styles and data of a tool's page beside it. */
export function publishTool({ id }) {
  if (!isBuilt(id)) return;
  const dist = getToolDist(id);
  cpSync(dist, join(distDir, id), {
    recursive: true,
    filter: (source) => !LOCAL_FILES.some((name) => source === join(dist, name)),
  });
}
