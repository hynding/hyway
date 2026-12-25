/**
 * What a game file's `## Engine` says a host reads from a game and does to it. `options`
 * are the options a host sets one by one where it cannot hand over a whole shape; `random`
 * is the phrase of the export that makes a random from a seed, or "" when the game draws
 * nothing. Each of `shows` and `does` is the name the host calls it by and the `source` it
 * stands for: a field of the state or the options or a function of the game for `shows`,
 * a creation or a transition for `does`. `isReporting` says that what it does hands the
 * events it reports to the host.
 */
export interface HywayEngine {
  readonly options: readonly string[];
  readonly random: string;
  readonly isReporting: boolean;
  readonly shows: readonly { readonly name: string; readonly source: string }[];
  readonly does: readonly { readonly name: string; readonly source: string }[];
}
