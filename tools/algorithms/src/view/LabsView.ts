import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import { NodeRenderer } from "hyway/web/renderers/NodeRenderer";
import type { Lab } from "../lab/Lab.ts";

/** The list of labs, by section. */
export class LabsView {
  private readonly container: HTMLElement;

  constructor(container: HTMLElement, labs: readonly Lab[]) {
    this.container = container;
    const sections = [...new Set(labs.map(({ section }) => section))].map((section) => {
      const links = labs
        .filter((lab) => lab.section === section)
        .map(({ id, title }): NodeTemplate => ["li", ["a", { href: `#${id}` }, title]]);
      return ["section", ["h2", section], ["ul", links]] satisfies NodeTemplate;
    });
    container.replaceChildren(new NodeRenderer().render(sections));
  }

  /** Marks a lab as the one being looked at. */
  setLab({ id }: Lab): void {
    for (const link of this.container.querySelectorAll("a")) {
      if (link.getAttribute("href") !== `#${id}`) {
        link.removeAttribute("aria-current");
        continue;
      }
      link.setAttribute("aria-current", "page");
      // On a small screen the list is one long row: show the part with this lab.
      this.container.scrollLeft = link.offsetLeft - this.container.offsetLeft;
    }
  }
}
