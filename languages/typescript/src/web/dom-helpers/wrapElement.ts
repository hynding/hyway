import type { ElementFactoryType } from "./ElementFactoryType.js";

/** A chainable wrapper around `element`. */
export const wrapElement = (element: HTMLElement): ElementFactoryType => {
  const factory: ElementFactoryType = {
    clear: () => {
      element.innerHTML = "";
      return factory;
    },
    add: (...elements: ElementFactoryType[]) => {
      element.append(...elements.map((elf) => elf.get()));
      return factory;
    },
    attr: (name: string, value: string | number) => {
      element.setAttribute(name, `${value}`);
      return factory;
    },
    toggleClass: (className: string) => {
      element.classList.toggle(className);
      return factory;
    },
    ev: (eventName: string, callback: (elf: ElementFactoryType, e: Event) => void) => {
      element.addEventListener(eventName, (event) => {
        callback(factory, event);
      });
      return factory;
    },
    get: () => element,
  };
  return factory;
};
