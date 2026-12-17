import { component } from "../component.js";

/** The items a list shows until its `items2` prop is set. */
const PLACEHOLDER_ITEMS = [
  { name: "Item 1" },
  { name: "Item 2" },
  { name: "Item 3" },
  { name: "Item 4" },
  { name: "Item 5" },
];

/** Defines `localName` as a list element that repeats an `<li>` for each item in its `items2` prop. */
// eslint-disable-next-line hyway/file-name-matches-export -- published as hyway/web/components/elements/list; renamed in 2.0
export const registerListComponent = (localName = "hyway-list"): void => {
  component({
    name: localName,
    props: {
      component: "ul",
      itemComponent: "li",
      items2: PLACEHOLDER_ITEMS,
    },
    template: `
        <ul data-for-each="item in items2" part="list">
            <li data-bind="item.name"></li>
        </ul>
    `,
  });
};
