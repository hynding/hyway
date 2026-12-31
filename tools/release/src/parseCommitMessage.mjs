const CONVENTIONAL_HEADER = /^(\w+)(?:\(([^)]*)\))?(!)?:\s+(.*)$/;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE:\s*/;
/** A git trailer such as `Co-Authored-By: ...`, which ends the footer above it. */
const TRAILER = /^[A-Za-z]+(?:-[A-Za-z]+)+:\s/;

const isFooterEnd = (line) =>
  line.trim() === "" || TRAILER.test(line) || BREAKING_FOOTER.test(line);

/** The text of each breaking-change footer, up to a blank line, a trailer or the next such footer. */
function getBreakingNotes(lines) {
  return lines.flatMap((line, index) => {
    if (!BREAKING_FOOTER.test(line)) return [];
    const rest = lines.slice(index + 1);
    const end = rest.findIndex(isFooterEnd);
    const following = end === -1 ? rest : rest.slice(0, end);
    return [[line.replace(BREAKING_FOOTER, ""), ...following].join("\n").trim()];
  });
}

/**
 * The parts of a commit message: { header, type, scope, subject, isBreaking, breakingNotes }.
 * type and scope are null when the header does not follow conventional commits; subject is then the header.
 */
export function parseCommitMessage(message) {
  const lines = message.trim().split("\n");
  const header = lines[0].trim();
  const [, type = null, scope = null, bang, subject = header] =
    header.match(CONVENTIONAL_HEADER) ?? [];
  const breakingNotes = type === null ? [] : getBreakingNotes(lines.slice(1));
  return {
    header,
    type: type?.toLowerCase() ?? null,
    scope,
    subject,
    isBreaking: bang !== undefined || breakingNotes.length > 0,
    breakingNotes: breakingNotes.filter(Boolean),
  };
}
