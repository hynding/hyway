import { createClock } from "hyway/web/pages/createClock";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { showText } from "hyway/web/pages/showText";
import type { LabRun } from "../lab/LabRun.ts";

const WHOLE_RUN_MS = 9000;
const SHORTEST_STEP_MS = 40;
const LONGEST_STEP_MS = 900;

/** Goes through the steps of a run: on its own, one by one, or to any at once. */
export class StepPlayer {
  private readonly slider = getRequiredElement("step", HTMLInputElement);
  private readonly onStep: (step: number) => void;
  private readonly clock = createClock(() => {
    this.playOn();
  });
  private run: LabRun | null = null;
  private step = 0;
  private isPlaying = false;

  constructor(onStep: (step: number) => void) {
    this.onStep = onStep;
    this.slider.addEventListener("input", () => {
      this.goTo(Number(this.slider.value));
    });
    this.bindButton("play", () => {
      this.toggle();
    });
    this.bindButton("step-back", () => {
      this.goTo(this.step - 1);
    });
    this.bindButton("step-on", () => {
      this.goTo(this.step + 1);
    });
  }

  /** Shows a run at a step, or at its last one. */
  setRun(run: LabRun, step: number | null): void {
    this.run = run;
    this.slider.min = (run.firstStep ?? 0).toString();
    this.slider.max = run.lastStep.toString();
    this.goTo(step ?? run.lastStep);
  }

  private bindButton(id: string, act: () => void): void {
    getRequiredElement(id, HTMLButtonElement).addEventListener("click", act);
  }

  private goTo(step: number): void {
    this.setPlaying("stopped");
    this.show(step);
  }

  private show(step: number): void {
    if (this.run === null) return;
    const { firstStep = 0, lastStep, stepName } = this.run;
    this.step = Math.min(Math.max(step, firstStep), lastStep);
    this.slider.value = this.step.toString();
    showText("step-name", `${stepName} ${this.step} of ${lastStep}`);
    this.onStep(this.step);
  }

  private setPlaying(state: "playing" | "stopped"): void {
    this.isPlaying = state === "playing";
    showText("play", this.isPlaying ? "Pause" : "Play");
    if (!this.isPlaying) this.clock.schedule(null);
  }

  private toggle(): void {
    if (this.run === null) return;
    if (this.isPlaying) {
      this.setPlaying("stopped");
      return;
    }
    const { firstStep = 0, lastStep } = this.run;
    this.setPlaying("playing");
    this.show(this.step === lastStep ? firstStep : this.step);
    this.playOnLater(this.run);
  }

  private playOnLater({ firstStep = 0, lastStep }: LabRun): void {
    const stepMs = WHOLE_RUN_MS / Math.max(lastStep - firstStep, 1);
    this.clock.schedule(Math.min(Math.max(stepMs, SHORTEST_STEP_MS), LONGEST_STEP_MS));
  }

  private playOn(): void {
    if (this.run === null) return;
    this.show(this.step + 1);
    if (this.step === this.run.lastStep) this.setPlaying("stopped");
    else this.playOnLater(this.run);
  }
}
