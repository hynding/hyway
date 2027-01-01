import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import { NodeRenderer } from "hyway/web/renderers/NodeRenderer";
import { getCheckedValues } from "../lab/getCheckedValues.ts";
import type { LabSetting } from "../lab/LabSetting.ts";
import type { LabValues } from "../lab/LabValues.ts";
import { getSettingTemplate } from "./getSettingTemplate.ts";

/** The form with a lab's settings. */
export class SettingsView {
  private readonly renderer = new NodeRenderer();
  private readonly form: HTMLFormElement;
  private readonly onChange: (values: LabValues) => void;
  private settings: readonly LabSetting[] = [];
  private values: LabValues = {};

  constructor(form: HTMLFormElement, onChange: (values: LabValues) => void) {
    this.form = form;
    this.onChange = onChange;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
    });
    form.addEventListener("input", () => {
      this.takeValues();
    });
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      onChange(getCheckedValues(this.settings, {}));
    });
  }

  setLab(settings: readonly LabSetting[], values: LabValues): void {
    this.settings = settings;
    const controls = settings.map((setting): NodeTemplate | null =>
      getSettingTemplate(setting, values[setting.id] ?? setting.start),
    );
    const startOver = ["button", { type: "reset", className: "button button--ghost" }, "Reset"];
    this.form.replaceChildren(this.renderer.render([...controls, startOver as NodeTemplate]));
    this.show(values);
  }

  /** Sets the controls to `values`, and hides those that have no say beside the others. */
  show(values: LabValues): void {
    this.values = values;
    for (const setting of this.settings) {
      const control = this.form.elements.namedItem(setting.id);
      const isControl = control instanceof HTMLInputElement || control instanceof HTMLSelectElement;
      if (setting.kind === "drawn" || !isControl) continue;
      control.value = values[setting.id] ?? setting.start;
      const label = control.closest("label");
      if (label === null) continue;
      label.hidden = setting.isUsed?.(values) === false;
      const shown = label.querySelector(".setting-value");
      if (shown !== null) shown.textContent = control.value;
    }
  }

  private takeValues(): void {
    const values = { ...this.values };
    for (const [id, value] of new FormData(this.form)) {
      if (typeof value === "string") values[id] = value;
    }
    this.onChange(getCheckedValues(this.settings, values));
  }
}
