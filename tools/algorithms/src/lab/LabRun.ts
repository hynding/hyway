import type { Frame } from "./Frame.ts";

/** An algorithm let loose on what a lab's settings say, to look at one step at a time. */
export interface LabRun {
  /** What one step is, such as `round`. */
  readonly stepName: string;
  /** The first step there is something to show of. Default 0. */
  readonly firstStep?: number;
  readonly lastStep: number;
  readonly getFrame: (step: number) => Frame;
}
