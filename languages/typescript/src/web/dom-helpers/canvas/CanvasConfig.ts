/** Where a `Canvas` finds or creates its canvas element, and its size. */
export interface CanvasConfig {
  /** The element a new canvas goes in, used when `selector` is empty. */
  parentSelector: string;
  /** The existing canvas element to draw on. */
  selector: string;
  width: number;
  height: number;
  /** The drawing context; only `"2d"` is supported. */
  context: string;
}
