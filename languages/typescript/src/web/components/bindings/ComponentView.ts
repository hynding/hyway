/** A render that runs when its state key changes. */
interface Watcher {
  key: string;
  render: () => void;
}

/** An event listener that the view removes when the element disconnects. */
interface Listener {
  target: EventTarget;
  type: string;
  listener: EventListener;
}

/** What a connected component renders and listens to: the directives bound in its root. */
export class ComponentView {
  private readonly watchers: Watcher[] = [];
  private readonly listeners: Listener[] = [];

  /** Runs `render` now and whenever `key` changes. */
  watch(key: string, render: () => void): void {
    this.watchers.push({ key, render });
  }

  /** Adds `listener` to `target` until the view detaches. */
  listen(target: EventTarget, type: string, listener: EventListener): void {
    target.addEventListener(type, listener);
    this.listeners.push({ target, type, listener });
  }

  /** Renders what watches any of `keys`. */
  refresh(keys: readonly string[]): void {
    this.watchers
      .filter(({ key }) => keys.includes(key))
      .forEach(({ render }) => {
        render();
      });
  }

  /** Renders everything the view watches. */
  refreshAll(): void {
    this.watchers.forEach(({ render }) => {
      render();
    });
  }

  /** Removes the listeners, for an element leaving the document. */
  detach(): void {
    this.listeners.forEach(({ target, type, listener }) => {
      target.removeEventListener(type, listener);
    });
  }

  /** Adds the listeners back, for an element returning to the document. */
  attach(): void {
    this.listeners.forEach(({ target, type, listener }) => {
      target.addEventListener(type, listener);
    });
  }
}
