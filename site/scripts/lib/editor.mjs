import { url } from "./util.mjs";

/** Where the editor opens a hyway file, by its path from the repository's root. */
export const editorUrl = (repoPath) => `${url("editor/")}#${repoPath}`;
