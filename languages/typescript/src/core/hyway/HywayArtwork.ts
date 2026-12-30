/**
 * What a file says of the pictures of a game's `ui/svg/`: the names its `## Inks` gives to what
 * shapes are often said to be (`limb` for `lined #264653, 7 thick`), the icons of hyway's own its
 * `## Icons` asks for and in what colour, and its pictures, `## tile {value} (&)`, each with the
 * lines that draw it. A picture that says no size is a part that others draw.
 */
export interface HywayArtwork {
  readonly inks: Readonly<Record<string, string>>;
  readonly icons: readonly { readonly name: string; readonly colour: string }[];
  readonly pictures: readonly { readonly name: string; readonly lines: readonly string[] }[];
}
