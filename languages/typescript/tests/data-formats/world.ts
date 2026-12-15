import { world } from '@cucumber/cucumber'

/** Scenario state for the data format steps: the options given and the outcome of the last action. */
export interface DataFormatsState {
  options: [string, string][]
  outcome: { value: unknown } | { error: Error } | null
}

/** The current scenario's data format state. */
export function getState(): DataFormatsState {
  world.dataFormats ??= { options: [], outcome: null }
  return world.dataFormats
}

/** Runs `action` and keeps its value, or the error it threw. */
export function attempt(action: () => unknown): void {
  try {
    getState().outcome = { value: action() }
  } catch (error) {
    getState().outcome = { error: error as Error }
  }
}

/** The value of the last action; fails when it threw. */
export function getValue(): unknown {
  const { outcome } = getState()
  if (outcome === null) throw new Error('no outcome: add a step that parses, writes or converts')
  if ('error' in outcome) throw outcome.error
  return outcome.value
}

/** The error the last action threw; fails when it succeeded. */
export function getError(): Error {
  const { outcome } = getState()
  if (outcome === null || !('error' in outcome)) throw new Error(`expected a failure, got ${JSON.stringify(outcome)}`)
  return outcome.error
}
