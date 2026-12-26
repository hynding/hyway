/** What a run of the hyway command says, a line at a time, and the code its process ends with. */
export interface HywayCommandResult {
  readonly lines: readonly string[];
  readonly exitCode: 0 | 1;
}
