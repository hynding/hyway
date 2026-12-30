import type { GridPoint } from "../../core/index.js";

/** What a motion makes of a picture at one moment, beside where and how it is drawn at rest. */
export interface MotionLook {
  /** How many cells it is away from its place. */
  readonly shift: GridPoint;
  readonly scale: number;
  /** Degrees clockwise it is turned by, beside its own turn. */
  readonly turn: number;
  readonly opacity: number;
  /** How far it has lost its colours, from 0 to 1. */
  readonly grey: number;
  /** How strongly it flares, from 0 to 1. */
  readonly flare: number;
}
