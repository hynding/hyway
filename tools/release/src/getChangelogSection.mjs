import { getCommitBumpLevel } from "./getCommitBumpLevel.mjs";
import { parseCommitMessage } from "./parseCommitMessage.mjs";

const BREAKING_TITLE = "Breaking changes";
const OTHER_TITLE = "Changed";
const TITLES_BY_TYPE = { feat: "Added", fix: "Fixed", perf: "Faster" };
/** Types whose name is left out of an entry; any other prefix may be part of a free-form message. */
const NAMED_TYPES = new Set([...Object.keys(TITLES_BY_TYPE), "refactor", "revert"]);
const TITLE_ORDER = [BREAKING_TITLE, "Added", "Fixed", "Faster", OTHER_TITLE];
const CODE_SPAN = /(`[^`]*`)/;
const NO_CHANGES = "No changes to the code.";

/** Text with the characters Markdown would swallow (`<name>`, `*`) escaped outside code spans. */
function escapeMarkdown(text) {
  return text
    .split(CODE_SPAN)
    .map((part, index) => (index % 2 === 1 ? part : part.replace(/[<*]/g, "\\$&")))
    .join("");
}

function getTitle({ type, isBreaking }) {
  return isBreaking ? BREAKING_TITLE : (TITLES_BY_TYPE[type] ?? OTHER_TITLE);
}

/** A breaking note after its entry: a list goes below it, anything else on the same line. */
function getNoteText(note) {
  const lines = escapeMarkdown(note).split("\n");
  if (lines[0].startsWith("- ")) return `:\n${lines.map((line) => `  ${line}`).join("\n")}`;
  return `: ${lines.map((line) => line.trim()).join(" ")}`;
}

function getEntry({ header, type, scope, subject, isBreaking, breakingNotes }) {
  const isNamed = isBreaking || NAMED_TYPES.has(type);
  const scopeText = isNamed && scope !== null ? `**${scope}:** ` : "";
  const text = escapeMarkdown(isNamed ? subject : header);
  return `- ${scopeText}${text}${breakingNotes.map(getNoteText).join("")}`;
}

/**
 * The changelog section of one release, as Markdown that starts at its `## <version> (<date>)` heading.
 * Only commits that ask for a release are listed, in the order given.
 */
export function getChangelogSection({ version, date, messages }) {
  const commits = messages
    .filter((message) => getCommitBumpLevel(message) !== null)
    .map(parseCommitMessage);
  const groups = TITLE_ORDER.map((title) => ({
    title,
    entries: commits.filter((commit) => getTitle(commit) === title).map(getEntry),
  })).filter(({ entries }) => entries.length > 0);
  const body = groups.map(({ title, entries }) => `### ${title}\n\n${entries.join("\n")}`);
  return [`## ${version} (${date})`, ...(body.length > 0 ? body : [NO_CHANGES])].join("\n\n");
}
