/** Every element in the document that `selector` matches. */
export const qsa = (selector: string): NodeListOf<Element> => document.querySelectorAll(selector);
