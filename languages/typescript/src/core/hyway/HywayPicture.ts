/**
 * What a page file's `## Pictures` says of one: how many cells a frame of it is wide and high, how
 * many frames its file holds side by side, and its poses. Each pose has the frames that show one
 * after the other, the first being 0, for so many ticks each. It plays over and over, or once, and
 * then stays at its last frame.
 */
export interface HywayPicture {
  readonly name: string;
  readonly width: string;
  readonly height: string;
  readonly frames: number;
  readonly poses: readonly {
    readonly name: string;
    readonly frames: readonly number[];
    readonly ticksPerFrame: number;
    readonly isLooping: boolean;
  }[];
}
