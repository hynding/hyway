import { component } from "../component.js";

/** Defines `localName` as a box element that wraps its children in a `<div part="box">` in its shadow root. */
// eslint-disable-next-line hyway/file-name-matches-export -- published as hyway/web/components/elements/box; renamed in 2.0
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
