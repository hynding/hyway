/** A line that draws a picture, with the lines indented under it. */
export interface PictureLine {
  readonly text: string;
  readonly inner: readonly PictureLine[];
}
