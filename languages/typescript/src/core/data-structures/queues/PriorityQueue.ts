import { getRequiredItem } from "../arrays/getRequiredItem.js";

/** An item in the queue; `order` counts the items added before it, which settles ties. */
interface Entry<Item> {
  item: Item;
  priority: number;
  order: number;
}

const isBefore = <Item>(entry: Entry<Item>, other: Entry<Item>): boolean =>
  entry.priority < other.priority ||
  (entry.priority === other.priority && entry.order < other.order);

/**
 * A queue that gives the item of the lowest priority first, and items of one priority in the order
 * they were added. A binary heap: adding and taking cost the logarithm of its size.
 */
export class PriorityQueue<Item> {
  private readonly heap: Entry<Item>[] = [];
  private addedCount = 0;

  /** How many items wait in the queue. */
  get size(): number {
    return this.heap.length;
  }

  /** Adds an item; throws a RangeError when the priority is not a number. */
  add(item: Item, priority: number): void {
    if (Number.isNaN(priority)) throw new RangeError("priority must be a number");
    const entry = { item, priority, order: this.addedCount };
    this.addedCount += 1;
    let index = this.heap.length;
    this.heap.push(entry);
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = getRequiredItem(this.heap, parentIndex);
      if (!isBefore(entry, parent)) break;
      this.heap[index] = parent;
      index = parentIndex;
    }
    this.heap[index] = entry;
  }

  /** Takes the first item out of the queue; null when the queue is empty. */
  takeFirst(): Item | null {
    const first = this.heap[0];
    const last = this.heap.pop();
    if (first === undefined || last === undefined) return null;
    if (this.heap.length > 0) this.settleFromTop(last);
    return first.item;
  }

  /** Puts `entry` in the place of the first one, then below every entry that comes before it. */
  private settleFromTop(entry: Entry<Item>): void {
    let index = 0;
    for (;;) {
      const child = this.getFirstChild(index);
      if (child === null || !isBefore(child.entry, entry)) break;
      this.heap[index] = child.entry;
      index = child.index;
    }
    this.heap[index] = entry;
  }

  /** Whichever of the two entries below `index` comes first. */
  private getFirstChild(index: number): { index: number; entry: Entry<Item> } | null {
    const leftIndex = 2 * index + 1;
    const left = this.heap[leftIndex];
    if (left === undefined) return null;
    const right = this.heap[leftIndex + 1];
    return right !== undefined && isBefore(right, left)
      ? { index: leftIndex + 1, entry: right }
      : { index: leftIndex, entry: left };
  }
}
