import type { ObstacleKind } from "./types.ts";

export interface WaveEntry {
  kind: ObstacleKind;
  /** Distance into the wave: further ahead for obstacles ahead, further back for chasers. */
  offset: number;
}

/**
 * Waves of obstacles, each a mix of actions to chain in quick succession.
 * A wave's size is its number of obstacles; bigger waves unlock as the game goes on.
 */
export const WAVE_PATTERNS: readonly (readonly WaveEntry[])[] = [
  [{ kind: "hurdle", offset: 0 }],
  [{ kind: "beam", offset: 0 }],
  [{ kind: "drone", offset: 0 }],
  [{ kind: "brute", offset: 0 }],
  [
    { kind: "hurdle", offset: 0 },
    { kind: "drone", offset: 600 },
  ],
  [
    { kind: "beam", offset: 0 },
    { kind: "hurdle", offset: 900 },
  ],
  [
    { kind: "hurdle", offset: 0 },
    { kind: "brute", offset: 0 },
  ],
  [
    { kind: "drone", offset: 0 },
    { kind: "beam", offset: 700 },
  ],
  [
    { kind: "hurdle", offset: 0 },
    { kind: "beam", offset: 900 },
    { kind: "drone", offset: 1700 },
  ],
  [
    { kind: "beam", offset: 0 },
    { kind: "drone", offset: 700 },
    { kind: "brute", offset: 0 },
  ],
];

/** The largest wave in `WAVE_PATTERNS`, and so the highest allowed max wave size. */
export const LARGEST_WAVE_SIZE = Math.max(...WAVE_PATTERNS.map((wave) => wave.length));

/** How far the wave reaches ahead of where it starts; the next gap is measured from there. */
export function waveLength(wave: readonly WaveEntry[]): number {
  return Math.max(...wave.map((entry) => entry.offset));
}
