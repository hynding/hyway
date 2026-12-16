/** A `data-for-each="<id> in <data>"` element and the children it repeats for each item. */
export interface Iteration {
  /** The element whose children repeat. */
  content: Element;
  /** The item's name in the children's `data-bind="<id>.<field>"`. */
  id: string;
  /** The state key that holds the list. */
  data: string;
  /** Copies of the element's children, taken before the first render. */
  children: Node[];
}
