import type { GridPoint } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import type { SpriteMotion } from "./SpriteMotion.js";

/**
 * A picture on a board, the same object for as long as nothing about it changes. `number` is
 * its own from the scene that brings it to the one it is gone from. `change` is how it came to be
 * as it is: put there, grown there, fallen there, slid there in `ms` milliseconds, or fading away,
 * which begins `after` milliseconds. Beside that it may shake or glow once, and `motion` is what it
 * does by itself, null for nothing. All of these began at one time, which a picture that takes
 * the place of another one with the same `beginning` shares with it.
 */
export interface BoardPicture {
  readonly number: number;
  readonly beginning: number;
  readonly sprite: BoardSprite;
  readonly change:
    | { readonly kind: "placed" }
    | { readonly kind: "popped" }
    | { readonly kind: "dropped" }
    | { readonly kind: "slid"; readonly from: GridPoint; readonly ms: number }
    | { readonly kind: "fading"; readonly after: number };
  readonly isShaking: boolean;
  readonly isGlowing: boolean;
  readonly motion: SpriteMotion | null;
}
