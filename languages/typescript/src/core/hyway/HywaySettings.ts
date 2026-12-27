/**
 * What a project's `hyway.yaml` says. `formatters` are the commands that lay out written-out
 * code, by file ending without its dot (`formatters.rs`): each reads the code from its
 * standard input and gives it back laid out, with `{file}` standing for the file's path.
 */
export interface HywaySettings {
  readonly formatters: Readonly<Record<string, string>>;
}
