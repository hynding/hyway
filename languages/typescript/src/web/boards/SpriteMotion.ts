import type { GridPoint } from "../../core/index.js";

/**
 * What a picture does on the board by itself, after waiting `after` milliseconds. It slides to
 * another place, starts towards one and comes back (`nudging`), or falls from one to its own,
 * faster the further it is. It swells and vanishes (`bursting`), flies apart (`blowingUp`), turns
 * grey for good (`freezing`), rises as it fades (`floatingUp`), spreads out from nothing
 * (`rippling`) or appears (`fadingIn`). One that is `breathing` never stops, out of step with those
 * around it.
 */
export type SpriteMotion = { readonly after?: number } & (
  | { readonly kind: "sliding" | "nudging"; readonly to: GridPoint }
  | { readonly kind: "falling"; readonly from: GridPoint }
  | {
      readonly kind:
        | "bursting"
        | "blowingUp"
        | "freezing"
        | "floatingUp"
        | "rippling"
        | "fadingIn"
        | "breathing";
    }
);
