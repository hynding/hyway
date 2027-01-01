import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/** How something moves, and what can be measured of it. */
export interface KalmanModel {
  /** Turns a state into the next one. */
  readonly transition: Matrix;
  /** How the next state may differ from that (a covariance). */
  readonly transitionNoise: Matrix;
  /** Turns a state into what is measured of it. */
  readonly measurement: Matrix;
  /** How a measurement may differ from that (a covariance). */
  readonly measurementNoise: Matrix;
}
