/** Scenario state for the data format steps: the options given and the outcome of the last action. */
export interface DataFormatsState {
  options: [string, string][];
  outcome: { value: unknown } | { error: Error } | null;
}

/** Runs `action` and keeps its value, or the error it threw. */
export function attempt(state: DataFormatsState, action: () => unknown): void {
  try {
    state.outcome = { value: action() };
  } catch (error) {
    state.outcome = { error: error instanceof Error ? error : new Error(String(error)) };
  }
}

/** The value of the last action; fails when it threw. */
export function getValue(state: DataFormatsState): unknown {
  const { outcome } = state;
  if (outcome === null) throw new Error("no outcome: add a step that parses, writes or converts");
  if ("error" in outcome) throw outcome.error;
  return outcome.value;
}

/** The error the last action threw; fails when it succeeded. */
export function getError(state: DataFormatsState): Error {
  const { outcome } = state;
  if (outcome === null || !("error" in outcome)) {
    throw new Error(`expected a failure, got ${JSON.stringify(outcome)}`);
  }
  return outcome.error;
}
