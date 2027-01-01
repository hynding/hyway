import { getRequiredItem } from "hyway/core";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { showText } from "hyway/web/pages/showText";
import { getCheckedValues } from "../lab/getCheckedValues.ts";
import type { Lab } from "../lab/Lab.ts";
import type { LabRun } from "../lab/LabRun.ts";
import type { LabValues } from "../lab/LabValues.ts";
import { FindingsView } from "./FindingsView.ts";
import { getLabChoice } from "./getLabChoice.ts";
import { getLabHash } from "./getLabHash.ts";
import { LabsView } from "./LabsView.ts";
import { SceneView } from "./SceneView.ts";
import { SettingsView } from "./SettingsView.ts";
import { StepPlayer } from "./StepPlayer.ts";

/** What is being looked at. */
interface Looked {
  readonly lab: Lab;
  readonly values: LabValues;
  readonly run: LabRun;
}

/** The page: shows the lab its address names, and keeps the address at what is shown. */
export class AlgorithmsPage {
  private readonly labs: readonly Lab[];
  private readonly list: LabsView;
  private readonly findings = new FindingsView();
  private readonly scene = new SceneView(getRequiredElement("scene", HTMLElement), (place) => {
    if (this.looked === null) return;
    const { lab, values } = this.looked;
    if (lab.pressing !== undefined) this.change(lab.pressing.getPressed(values, place));
  });
  private readonly settings = new SettingsView(
    getRequiredElement("settings", HTMLFormElement),
    (values) => {
      this.change(values);
    },
  );
  private readonly player = new StepPlayer((step) => {
    this.showStep(step);
  });
  private looked: Looked | null = null;

  constructor(labs: readonly Lab[]) {
    this.labs = labs;
    this.list = new LabsView(getRequiredElement("labs", HTMLElement), labs);
  }

  /** Shows what an address asks for; the first lab when it names none. */
  open(hash: string): void {
    const { id, values, step } = getLabChoice(hash);
    const lab = this.labs.find((other) => other.id === id) ?? getRequiredItem(this.labs, 0);
    const checked = getCheckedValues(lab.settings, values);
    this.list.setLab(lab);
    this.scene.setLab(lab);
    this.settings.setLab(lab.settings, checked);
    showText("lab-section", lab.section);
    showText("lab-title", lab.title);
    showText("lab-summary", lab.summary);
    showText("hint", lab.pressing?.hint ?? "");
    this.look(lab, checked, step);
  }

  private change(values: LabValues): void {
    if (this.looked === null) return;
    this.settings.show(values);
    this.look(this.looked.lab, values, null);
  }

  private look(lab: Lab, values: LabValues, step: number | null): void {
    const run = lab.getRun(values);
    this.looked = { lab, values, run };
    this.findings.setSources(lab.getSources(values));
    this.player.setRun(run, step);
  }

  private showStep(step: number): void {
    if (this.looked === null) return;
    const { lab, values, run } = this.looked;
    const frame = run.getFrame(step);
    this.scene.show(frame);
    this.findings.show(frame);
    showText("note", frame.note);
    const hash = getLabHash(lab, values, step === run.lastStep ? null : step);
    history.replaceState(null, "", hash);
  }
}
