/** How pictures appear, go away and draw the eye, the same on every board. Lengths are in cells. */
export const PICTURE_MOTION = {
  /** How long a picture takes to grow in, and the size it starts at. */
  popMs: 180,
  popScale: 0.4,
  /** How long a picture takes to fall into its place, faster and faster, and from how high. */
  dropMs: 320,
  dropCells: 1.25,
  /** How long a picture takes to fade away, and the size it ends at. */
  fadeMs: 150,
  fadeScale: 1.6,
  /** How long a picture shakes, how often it goes to and fro, and how far. */
  shakeMs: 320,
  shakeWaves: 3,
  shakeCells: 0.12,
  /** How long a glow takes to go out, how wide it is at first, and its colour. */
  glowMs: 600,
  glowCells: 0.6,
  glowColour: "#a6f4c5",
} as const;
