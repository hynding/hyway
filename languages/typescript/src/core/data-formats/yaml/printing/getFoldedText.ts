// Folding for `>` block scalars, as js-yaml's presenter does it: long lines break at single
// spaces, and a line break between two ordinary lines is doubled so it survives folding.

const BREAK_POINT = / [^ \t]/g
const LINE_AFTER_BREAKS = /(\n+)([^\n]*)/g

/** The text of a folded block scalar whose lines are at most `width` long where a space allows a break. */
export function getFoldedText(text: string, width: number): string {
  const firstBreak = text.includes('\n') ? text.indexOf('\n') : text.length
  let result = getFoldedLine(text.slice(0, firstBreak), width)
  let previousIsMoreIndented = text[0] === '\n' || isMoreIndented(text)
  for (const [, breaks, line] of text.slice(firstBreak).matchAll(LINE_AFTER_BREAKS)) {
    const moreIndented = isMoreIndented(line)
    const extraBreak = !previousIsMoreIndented && !moreIndented && line !== '' ? '\n' : ''
    result += breaks + extraBreak + getFoldedLine(line, width)
    previousIsMoreIndented = moreIndented
  }
  return result
}

function isMoreIndented(line: string): boolean {
  return line[0] === ' ' || line[0] === '\t'
}

function getFoldedLine(line: string, width: number): string {
  if (line === '' || isMoreIndented(line)) return line
  let result = ''
  let start = 0
  let current = 0
  for (const match of line.matchAll(BREAK_POINT)) {
    const next = match.index
    if (next - start > width) {
      const end = current > start ? current : next
      result += `\n${line.slice(start, end)}`
      start = end + 1
    }
    current = next
  }
  result += '\n'
  if (line.length - start > width && current > start) result += `${line.slice(start, current)}\n${line.slice(current + 1)}`
  else result += line.slice(start)
  return result.slice(1)
}
