/** How pictures appear and go away, the same on every board. */
export const PICTURE_MOTION = {
  /** How long a picture takes to grow in, and the size it starts at. */
  popMs: 180,
  popScale: 0.4,
  /** How long a picture takes to fade away, and the size it ends at. */
  fadeMs: 150,
  fadeScale: 1.6,
} as const;
