/** What came of a scenario; a failed one says at which step, as the feature words it, and why. */
export interface ScenarioResult {
  /** The feature's path from the project's root. */
  readonly path: string;
  readonly name: string;
  readonly failure: { readonly step: string; readonly message: string } | null;
}
