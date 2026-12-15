/**
 * Most values and string characters that aliases may expand to in one document, so a small
 * document of nested aliases ("billion laughs") fails instead of exhausting memory once the
 * value is copied, written as JSON or dumped.
 */
const MAX_ALIAS_EXPANSION = 1_000_000

/** Where a checkpoint was taken. */
export interface Checkpoint {
  journalLength: number
  expansion: number
}

/**
 * The anchored values of one document. A checkpoint lets a lookahead that fails undo the
 * anchors and alias expansions it read, without copying every anchor.
 */
export class Anchors {
  private readonly values = new Map<string, unknown>()
  /** Each anchor set since the oldest open checkpoint, with whether it was set before and its old value. */
  private readonly journal: { name: string, hadValue: boolean, replaced: unknown }[] = []
  private openCheckpoints = 0
  private expansion = 0

  set(name: string, value: unknown): void {
    if (this.openCheckpoints > 0) {
      this.journal.push({ name, hadValue: this.values.has(name), replaced: this.values.get(name) })
    }
    this.values.set(name, value)
  }

  /** The value anchored as `name`, or the message that says why there is none. */
  expand(name: string): { value: unknown } | { error: string } {
    if (!this.values.has(name)) return { error: `unidentified alias "${name}"` }
    const value = this.values.get(name)
    this.expansion += getExpansionSize(value, MAX_ALIAS_EXPANSION - this.expansion)
    if (this.expansion > MAX_ALIAS_EXPANSION) {
      return { error: `aliases expand beyond ${MAX_ALIAS_EXPANSION} values and characters` }
    }
    return { value }
  }

  checkpoint(): Checkpoint {
    this.openCheckpoints += 1
    return { journalLength: this.journal.length, expansion: this.expansion }
  }

  /** Keeps what was read since the last checkpoint. */
  commit(): void {
    this.closeCheckpoint()
  }

  /** Undoes the anchors and expansions read since `checkpoint`. */
  rollBack(checkpoint: Checkpoint): void {
    for (const { name, hadValue, replaced } of this.journal.splice(checkpoint.journalLength).reverse()) {
      if (hadValue) this.values.set(name, replaced)
      else this.values.delete(name)
    }
    this.expansion = checkpoint.expansion
    this.closeCheckpoint()
  }

  private closeCheckpoint(): void {
    this.openCheckpoints -= 1
    if (this.openCheckpoints === 0) this.journal.length = 0
  }
}

// One per value plus the length of every string and key, counted only until it passes `limit`.
// Aliased values are shared, so the count walks what a copy would hold.
function getExpansionSize(value: unknown, limit: number): number {
  let size = 0
  const pending = [value]
  while (pending.length > 0 && size <= limit) {
    const next = pending.pop()
    size += 1
    if (typeof next === 'string') {
      size += next.length
    } else if (Array.isArray(next)) {
      for (const item of next) pending.push(item)
    } else if (typeof next === 'object' && next !== null) {
      for (const [key, entry] of Object.entries(next)) {
        size += key.length
        pending.push(entry)
      }
    }
  }
  return size
}
