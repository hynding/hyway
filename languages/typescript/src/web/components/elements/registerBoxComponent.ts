import { component } from "../component.js";

/** Defines `localName` as a box element that wraps its children in a `<div part="box">` in its shadow root. */
export const registerBoxComponent = (localName = "hyway-box"): void => {
  component({
    name: localName,
    shadow: true,
    props: {
      tag: "div",
    },
    template: `
        <div part="box">
            <slot></slot>
        </div>
    `,
  });
};
