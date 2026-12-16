export const qs = <T>(selector: string) => document.querySelector(selector) as T;
export const qsa = (selector: string): NodeListOf<Element> => document.querySelectorAll(selector);
export const ce = (elementName: string): HTMLElement => document.createElement(elementName);
