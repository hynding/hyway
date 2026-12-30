const REPOSITORY = "https://github.com/hynding/hyway";
const BRANCH = "master";
/** The longest text put into an address: servers refuse much longer ones. */
const MAX_TEXT = 5000;

/** Where GitHub edits a file, or for a new one creates it, with its text there when it is short. */
export function getGitHubAddress(path: string, text: string, state: "new" | "changed"): string {
  if (state === "changed") return `${REPOSITORY}/edit/${BRANCH}/${path}`;
  const place = path.lastIndexOf("/");
  const words = new URLSearchParams({ filename: path.slice(place + 1) });
  if (text.length <= MAX_TEXT) words.set("value", text);
  return `${REPOSITORY}/new/${BRANCH}/${path.slice(0, place)}?${words}`;
}
