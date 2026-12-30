import type { Project } from "./Project.ts";

/** Loads the project that lies beside the script that asks for it. */
export async function loadProject(): Promise<Project> {
  const response = await fetch(new URL("project.json", import.meta.url));
  if (!response.ok) throw new Error(`cannot load the project: ${response.status}`);
  // scripts/build.mjs writes the file with this very script.
  return (await response.json()) as Project;
}
