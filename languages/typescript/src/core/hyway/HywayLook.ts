/**
 * How a page looks, as its `## Look` says it: the names it gives `colours`, how its parts lie where
 * that is not one under the other (`layout`, "" for that), and what each part says of itself. A part
 * may have a `state` it says it in, such as `hovered` or `status is won`, "" for always.
 */
export interface HywayLook {
  readonly colours: readonly { readonly name: string; readonly value: string }[];
  readonly layout: string;
  readonly parts: readonly {
    readonly name: string;
    readonly state: string;
    readonly says: readonly string[];
  }[];
}
