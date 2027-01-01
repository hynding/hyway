import { createPlot } from "../../lab/createPlot.ts";

/** The scene of the labs whose samples have two features, one across and one up. */
export const SCENE = { width: 640, height: 480 };
export const ACROSS = [-4 / 3, 4 / 3] as const;
export const UP = [-1, 1] as const;
export const PLOT = createPlot({ size: SCENE, across: ACROSS, up: UP });
export const SAMPLE_COUNT = 120;
export const SAMPLE_RADIUS = 5;

/** Where the samples of each pattern are, and how far they stray from there. */
export const CLOUDS = {
  middles: [
    [-0.65, -0.35],
    [0.6, -0.3],
    [0, 0.5],
  ],
  stray: 0.2,
} as const;
export const STRETCHED = { middles: [-0.8, 0, 0.8], length: 0.6, lean: 0.35, stray: 0.07 } as const;
export const MOONS = { radius: 0.6, shiftAcross: 0.3, shiftUp: 0.15, stray: 0.08 } as const;
export const RINGS = { radii: [0.25, 0.75], stray: 0.05 } as const;
export const CORNERS = { reach: 0.85, gap: 0.1 } as const;
