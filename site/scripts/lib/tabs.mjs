import { esc } from "./util.mjs";

/**
 * Tabs, the first one open. Each is a link to its panel, so without JavaScript the tabs are a list
 * of links and every panel shows; assets/site.js switches them and keeps the open one in the URL.
 */
export const tabs = (label, items) => `<div class="tabs" data-tabs>
<noscript><style>.tab-panel[hidden], .code-file[hidden] { display: block !important; }</style></noscript>
<div class="tab-list" role="tablist" aria-label="${esc(label)}">
${items
  .map(
    (item, index) =>
      `<a class="tab" id="tab-${item.id}" role="tab" href="#${item.id}" aria-controls="${item.id}" aria-selected="${index === 0}"${index === 0 ? "" : ' tabindex="-1"'}>${esc(item.label)}</a>`,
  )
  .join("\n")}
</div>
${items
  .map(
    (item, index) =>
      `<div class="tab-panel" id="${item.id}" role="tabpanel" aria-labelledby="tab-${item.id}"${index === 0 ? "" : " hidden"}>
${item.body}
</div>`,
  )
  .join("\n")}
</div>`;
