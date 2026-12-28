import { getTrailingRunLength } from "hyway/core";
import { itemName, itemUrl } from "../assets.ts";
import { queueEffects, queueGrid } from "../layout.ts";
import type { QueueEffects } from "../layout.ts";
import type { BoardRenderer, View } from "../renderer.ts";

/** Which items of a queue are lifted (selected) or just landed, counted from the top. */
interface ItemMarks {
  lifted: number;
  landed: number;
}

function createItem(item: number, slot: number): HTMLImageElement {
  const image = new Image();
  image.className = "item";
  image.src = itemUrl(item);
  image.alt = "";
  image.style.setProperty("--slot", String(slot));
  return image;
}

function createItems(queue: readonly number[], marks: ItemMarks): HTMLImageElement[] {
  return queue.map((item, slot) => {
    const fromTop = queue.length - slot;
    const image = createItem(item, slot);
    image.classList.toggle("lifted", fromTop <= marks.lifted);
    image.classList.toggle("landed", fromTop <= marks.landed);
    return image;
  });
}

function tubeClasses(view: View, index: number, effects: QueueEffects): Record<string, boolean> {
  return {
    selected: view.snapshot.selected === index,
    "hint-from": view.hint?.from === index,
    "hint-to": view.hint?.to === index,
    filled: effects.filled.has(index),
    rejected: effects.rejected.has(index),
  };
}

function createTube(view: View, index: number, effects: QueueEffects): HTMLButtonElement {
  const queue = view.snapshot.queues[index] ?? [];
  const tube = document.createElement("button");
  tube.type = "button";
  tube.className = "tube";
  tube.dataset.queue = String(index);
  const contents = queue.length === 0 ? "empty" : queue.map(itemName).join(" ");
  tube.setAttribute("aria-label", `Queue ${String(index + 1)}: ${contents}`);
  for (const [name, isOn] of Object.entries(tubeClasses(view, index, effects))) {
    tube.classList.toggle(name, isOn);
  }
  const marks: ItemMarks = {
    lifted: view.snapshot.selected === index ? getTrailingRunLength(queue) : 0,
    landed: effects.landed.get(index) ?? 0,
  };
  tube.append(...createItems(queue, marks));
  return tube;
}

/** Renders each queue as a button holding absolutely placed <img> items; CSS animates the effects. */
export function createDomRenderer(root: HTMLElement): BoardRenderer {
  let listener: (queue: number) => void = () => undefined;
  root.addEventListener("click", (event) => {
    const tube = event.target instanceof Element ? event.target.closest("[data-queue]") : null;
    if (tube instanceof HTMLElement) listener(Number(tube.dataset.queue));
  });
  return {
    render(view) {
      const grid = queueGrid(view.snapshot.queues.length);
      root.style.setProperty("--columns", String(grid.columns));
      root.style.setProperty("--size", String(view.snapshot.queueSize));
      const effects = queueEffects(view.events);
      root.replaceChildren(
        ...view.snapshot.queues.map((_, index) => createTube(view, index, effects)),
      );
    },
    onQueueClick(next) {
      listener = next;
    },
  };
}
