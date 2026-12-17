/** A sprite animation: frame indices into a sprite sheet, shown for `ticksPerFrame` ticks each. */
export interface Animation {
  frames: readonly number[];
  ticksPerFrame: number;
  /** Repeat from the first frame; otherwise hold the last frame. */
  loop: boolean;
}
