/**
 * What a mark's colour stands for; the stylesheet says which colour that is in light and in dark.
 * The six numbered ones tell things apart, in this order; the rest have a meaning of their own.
 */
export type Tone =
  | "first"
  | "second"
  | "third"
  | "fourth"
  | "fifth"
  | "sixth"
  | "strong"
  | "muted"
  | "faint"
  | "good"
  | "bad";
