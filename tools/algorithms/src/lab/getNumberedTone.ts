import type { Tone } from "./Tone.ts";

const NUMBERED_TONES: readonly Tone[] = ["first", "second", "third", "fourth", "fifth", "sixth"];

/** The colour of the thing at a place among those to tell apart; muted once there are no more. */
export const getNumberedTone = (index: number): Tone => NUMBERED_TONES[index] ?? "muted";
