import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { NodeRenderer } from "hyway/web/renderers/NodeRenderer";
import type { Frame } from "../lab/Frame.ts";
import { getSourceTemplate } from "./getSourceTemplate.ts";
import { getTableTemplate } from "./getTableTemplate.ts";

/** What is said beside a scene: its facts, its table, and the library functions at work. */
export class FindingsView {
  private readonly renderer = new NodeRenderer();
  private readonly facts = getRequiredElement("facts", HTMLElement);
  private readonly table = getRequiredElement("table", HTMLElement);
  private readonly sources = getRequiredElement("sources", HTMLElement);

  setSources(sources: readonly string[]): void {
    this.sources.replaceChildren(this.renderer.render(sources.map(getSourceTemplate)));
  }

  show({ facts, table }: Frame): void {
    const rows = facts.map(([name, value]): NodeTemplate => ["div", ["dt", name], ["dd", value]]);
    this.facts.replaceChildren(this.renderer.render(rows));
    this.table.replaceChildren(
      ...(table === undefined ? [] : [this.renderer.render(getTableTemplate(table))]),
    );
  }
}
