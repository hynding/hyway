/** The first element in the document that `selector` matches, or null. */
export const qs = (selector: string): Element | null => document.querySelector(selector);
