/** A chainable wrapper around one element. */
export interface ElementFactoryType {
  clear: () => ElementFactoryType;
  add: (...elements: ElementFactoryType[]) => ElementFactoryType;
  attr: (name: string, value: string) => ElementFactoryType;
  toggleClass: (className: string) => ElementFactoryType;
  ev: (
    eventName: string,
    callback: (element: ElementFactoryType, event: Event) => void,
  ) => ElementFactoryType;
  get: () => HTMLElement;
}
