import { HywayEditor } from "./HywayEditor.ts";
import { loadHighlighter } from "./highlighting/loadHighlighter.ts";
import { Drafts } from "./project/Drafts.ts";
import { loadProject } from "./project/loadProject.ts";
import { getParts } from "./view/getParts.ts";

const parts = getParts();
try {
  const [project, highlighter] = await Promise.all([loadProject(), loadHighlighter()]);
  const drafts = new Drafts(project, localStorage);
  const editor = new HywayEditor({ project, drafts, parts, highlighter });
  await editor.open(location.hash.slice(1));
} catch (error) {
  parts.status.textContent = "The editor could not start. Reload the page to try again.";
  throw error;
} finally {
  parts.editor.setAttribute("aria-busy", "false");
}
