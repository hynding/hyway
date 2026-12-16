import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { badge, breadcrumbs, pageHeader } from "./layout.mjs";
import { renderMarkdown } from "./markdown.mjs";
import {
  esc,
  read,
  repoRel,
  repoRoot,
  siteRoot,
  slug,
  sourceUrl,
  treeUrl,
  url,
  walk,
  words,
} from "./util.mjs";

const TS_SRC = join(repoRoot, "languages/typescript/src");
const RUST_SRC = join(repoRoot, "languages/rust/core/src");

const KINDS = {
  128: ["Classes", "class"],
  256: ["Interfaces", "interface"],
  64: ["Functions", "function"],
  2097152: ["Types", "type"],
  32: ["Constants", "const"],
  8: ["Enums", "enum"],
};

/** TypeDoc JSON for every public entry point of the TypeScript package. */
function typedocModel() {
  const out = join(mkdtempSync(join(tmpdir(), "hyway-typedoc-")), "api.json");
  const entries = ["core", "web", "node"].map((m) => join(TS_SRC, m, "index.ts"));
  execFileSync(
    join(siteRoot, "node_modules/.bin/typedoc"),
    [
      "--tsconfig",
      join(siteRoot, "typedoc.tsconfig.json"),
      "--entryPoints",
      ...entries,
      "--json",
      out,
      "--skipErrorChecking",
      "--logLevel",
      "Error",
    ],
    { cwd: siteRoot, stdio: "pipe" },
  );
  return JSON.parse(readFileSync(out, "utf8"));
}

function typeToString(t) {
  if (!t) return "unknown";
  switch (t.type) {
    case "intrinsic":
      return t.name;
    case "literal":
      return JSON.stringify(t.value);
    case "reference":
      return (
        t.name +
        (t.typeArguments?.length ? `<${t.typeArguments.map(typeToString).join(", ")}>` : "")
      );
    case "array":
      return `${typeToString(t.elementType)}[]`;
    case "union":
      return t.types.map(typeToString).join(" | ");
    case "intersection":
      return t.types.map(typeToString).join(" & ");
    case "tuple":
      return `[${(t.elements ?? []).map(typeToString).join(", ")}]`;
    case "typeOperator":
      return `${t.operator} ${typeToString(t.target)}`;
    case "indexedAccess":
      return `${typeToString(t.objectType)}[${typeToString(t.indexType)}]`;
    case "query":
      return `typeof ${typeToString(t.queryType)}`;
    case "reflection": {
      const sig = t.declaration?.signatures?.[0];
      if (sig)
        return `(${(sig.parameters ?? []).map(paramToString).join(", ")}) => ${typeToString(sig.type)}`;
      const props = (t.declaration?.children ?? []).map(
        (c) => `${c.name}${c.flags?.isOptional ? "?" : ""}: ${typeToString(c.type)}`,
      );
      return props.length ? `{ ${props.join("; ")} }` : "object";
    }
    default:
      return "…";
  }
}

const paramToString = (p) =>
  `${p.flags?.isRest ? "..." : ""}${p.name}${p.flags?.isOptional ? "?" : ""}: ${typeToString(p.type)}`;
const commentText = (c) =>
  (c?.summary ?? [])
    .map((p) => p.text)
    .join("")
    .trim();

function describe(decl, moduleName) {
  const source = decl.sources?.[0];
  const sig = decl.signatures?.[0];
  const file = source ? `languages/typescript/src/${source.fileName}` : null;
  const item = {
    name: decl.name,
    kind: decl.kind,
    kindLabel: KINDS[decl.kind]?.[1] ?? "export",
    module: moduleName,
    summary: commentText(decl.comment) || commentText(sig?.comment),
    file,
    line: source?.line,
    signature: "",
    params: [],
    members: [],
  };
  if (decl.kind === 64 && sig) {
    item.signature = `${decl.name}(${(sig.parameters ?? []).map(paramToString).join(", ")}): ${typeToString(sig.type)}`;
    item.params = (sig.parameters ?? []).map((p) => ({
      name: p.name,
      type: typeToString(p.type),
      doc: commentText(p.comment),
      optional: Boolean(p.flags?.isOptional),
    }));
  } else if (decl.kind === 128 || decl.kind === 256) {
    const ctor = decl.children?.find((c) => c.kind === 512)?.signatures?.[0];
    item.signature =
      decl.kind === 128
        ? `class ${decl.name}${ctor ? `(${(ctor.parameters ?? []).map(paramToString).join(", ")})` : ""}`
        : `interface ${decl.name}`;
    item.members = (decl.children ?? [])
      .filter((c) => c.kind !== 512 && !c.flags?.isPrivate && !c.flags?.isProtected)
      .map((c) => {
        const s = c.signatures?.[0];
        return {
          name: c.name,
          text: s
            ? `${c.name}(${(s.parameters ?? []).map(paramToString).join(", ")}): ${typeToString(s.type)}`
            : `${c.name}${c.flags?.isOptional ? "?" : ""}: ${typeToString(c.type)}`,
          doc: commentText(c.comment) || commentText(s?.comment),
        };
      });
  } else if (decl.kind === 2097152) {
    item.signature = `type ${decl.name} = ${typeToString(decl.type)}`;
  } else if (decl.kind === 32) {
    item.signature = `const ${decl.name}: ${typeToString(decl.type)}`;
  } else {
    item.signature = decl.name;
  }
  return item;
}

export function collectTypeScriptApi() {
  const model = typedocModel();
  const modules = model.children.map((m) => ({
    name: m.name,
    importPath: m.name === "core" ? "hyway/core" : `hyway/${m.name}`,
    items: (m.children ?? [])
      .map((c) => describe(c, m.name))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }));
  return modules;
}

/** Public items of the Rust core crate, read from the source (`pub fn|struct|enum|trait|type`). */
export function collectRustApi() {
  const files = walk(
    RUST_SRC,
    (f) => f.endsWith(".rs") && !f.endsWith("mod.rs") && !f.endsWith("lib.rs"),
  );
  return files
    .map((file) => {
      const text = read(file);
      const rel = repoRel(file);
      const modulePath = rel
        .replace(/^languages\/rust\/core\/src\//, "")
        .replace(/\.rs$/, "")
        .replace(/\//g, "::");
      const items = [];
      const lines = text.split("\n");
      lines.forEach((line, i) => {
        const m = line.match(/^pub\s+(fn|struct|enum|trait|type|const)\s+(\w+)(.*)$/);
        if (!m) return;
        const docs = [];
        for (let j = i - 1; j >= 0 && /^\s*(\/\/\/|#\[)/.test(lines[j]); j--)
          if (lines[j].trim().startsWith("///")) docs.unshift(lines[j].replace(/^\s*\/\/\/ ?/, ""));
        let sig = `${m[1]} ${m[2]}${m[3]}`.replace(/\s*\{.*$/, "").trim();
        items.push({
          kind: m[1],
          name: m[2],
          signature: sig,
          summary: docs.join(" ").trim(),
          line: i + 1,
        });
      });
      return { modulePath, file: rel, name: basename(file, ".rs"), items };
    })
    .filter((m) => m.items.length);
}

const normalise = (name) =>
  words(name)
    .filter((w) => !["get", "array", "from", "matrix"].includes(w))
    .map((w) => (w === "rng" ? "random" : w))
    .sort()
    .join(" ");

/** Cross-language parity: match TypeScript exports with Rust items by normalised word set. */
export function parityMatrix(tsModules, rustModules) {
  const rows = new Map();
  const touch = (key, label) =>
    rows.get(key) ?? rows.set(key, { label, ts: null, rust: null }).get(key);
  for (const item of tsModules.find((m) => m.name === "core")?.items ?? []) {
    if (!["function", "class", "type", "interface"].includes(item.kindLabel)) continue;
    const row = touch(normalise(item.name), item.name);
    row.ts = item.name;
  }
  for (const mod of rustModules) {
    for (const item of mod.items.filter((i) =>
      ["fn", "struct", "enum", "trait"].includes(i.kind),
    )) {
      const row = touch(normalise(item.name), item.name);
      row.rust = `${mod.modulePath}::${item.name}`;
      if (!row.ts) row.label = item.name;
    }
  }
  return [...rows.values()].sort(
    (a, b) =>
      Number(!!b.ts && !!b.rust) - Number(!!a.ts && !!a.rust) || a.label.localeCompare(b.label),
  );
}

const itemHtml = (item) => `
<article class="api-item" id="${slug(item.module + "-" + item.name)}">
  <h3>${esc(item.name)} ${badge(item.kindLabel, "accent")}${item.file ? `<a class="src" href="${sourceUrl(item.file, item.line)}">source</a>` : ""}</h3>
  ${item.summary ? `<p>${esc(item.summary)}</p>` : ""}
  <pre class="signature"><code>${esc(item.signature)}</code></pre>
  ${item.params.some((p) => p.doc) ? `<table class="params"><tbody>${item.params.map((p) => `<tr><td><code>${esc(p.name)}</code></td><td><code>${esc(p.type)}</code></td><td>${esc(p.doc)}</td></tr>`).join("")}</tbody></table>` : ""}
  ${item.members.length ? `<details><summary>${item.members.length} member${item.members.length === 1 ? "" : "s"}</summary><table class="params"><tbody>${item.members.map((m) => `<tr><td><code>${esc(m.text)}</code></td><td>${esc(m.doc)}</td></tr>`).join("")}</tbody></table></details>` : ""}
</article>`;

export function languagesIndexPage({ tsModules, rustModules, parity, tsFeatureCount }) {
  const tsCount = tsModules.reduce((n, m) => n + m.items.length, 0);
  const rustCount = rustModules.reduce((n, m) => n + m.items.length, 0);
  const shared = parity.filter((r) => r.ts && r.rust).length;
  const body = `
${pageHeader({ eyebrow: "Languages", title: "One toolkit, two languages", lead: "TypeScript is the primary package; the Rust core mirrors the shared primitives so games can run on either engine." })}
<ul class="grid">
  <li><a class="card" href="${url("languages/typescript/")}">
    <h2>TypeScript</h2>
    <p>The <code>hyway</code> npm package: core utilities, web (DOM/canvas) helpers and node tooling.</p>
    <div class="card__meta">${badge(`${tsCount} exports`, "accent")}${badge(`${tsModules.length} entry points`)}${badge("ESM")}</div>
  </a></li>
  <li><a class="card" href="${url("languages/rust/")}">
    <h2>Rust</h2>
    <p>The <code>hyway-core</code> crate: dependency-free counterpart of <code>hyway/core</code>.</p>
    <div class="card__meta">${badge(`${rustCount} public items`, "accent")}${badge(`${rustModules.length} modules`)}${badge("wasm-ready")}</div>
  </a></li>
</ul>
<h2 id="parity">Parity</h2>
<p>${shared} core primitives exist in both languages. Items are matched by name (<code>getMergedLine</code> ↔ <code>merged_line</code>).</p>
<div class="table-wrap"><table class="matrix">
  <thead><tr><th scope="col">Primitive</th><th scope="col">TypeScript</th><th scope="col">Rust</th></tr></thead>
  <tbody>
${parity.map((r) => `    <tr><th scope="row">${esc(r.label)}</th><td>${r.ts ? `<span class="yes" title="${esc(r.ts)}">✓</span>` : '<span class="no">–</span>'}</td><td>${r.rust ? `<span class="yes" title="${esc(r.rust)}">✓</span>` : '<span class="no">–</span>'}</td></tr>`).join("\n")}
  </tbody>
</table></div>`;
  return {
    title: "Languages",
    description: "TypeScript and Rust implementations in hyway.",
    active: "languages",
    body,
  };
}

const toc = (groups) =>
  `<aside class="toc" aria-label="On this page">${groups
    .map(
      (g) =>
        `<h2>${esc(g.title)}</h2><ul>${g.links.map((l) => `<li><a href="#${l.id}">${esc(l.label)}</a></li>`).join("")}</ul>`,
    )
    .join("")}</aside>`;

export function typescriptPage({ modules, readme }) {
  const groups = [
    { title: "Guide", links: [{ id: "guide", label: "Install & usage" }] },
    ...modules.map((m) => ({
      title: m.importPath,
      links: m.items.map((i) => ({ id: slug(m.name + "-" + i.name), label: i.name })),
    })),
  ];
  const body = `
${breadcrumbs([{ label: "Languages", href: url("languages/") }, { label: "TypeScript" }])}
${pageHeader({ eyebrow: "Language", title: "TypeScript", lead: "API reference generated with TypeDoc from <code>languages/typescript/src</code>.", actions: `<a class="button" href="https://www.npmjs.com/package/hyway">npm</a><a class="button button--ghost" href="${treeUrl("languages/typescript")}">Source</a>` })}
<div class="layout-docs">
  ${toc(groups)}
  <div>
    <section id="guide" class="prose" aria-label="Guide">${readme}</section>
    ${modules.map((m) => `<section aria-labelledby="mod-${m.name}"><h2 id="mod-${m.name}"><code>${esc(m.importPath)}</code></h2>${m.items.map(itemHtml).join("")}</section>`).join("\n")}
  </div>
</div>`;
  return {
    title: "TypeScript",
    description: "TypeScript API reference for hyway.",
    active: "languages",
    body,
  };
}

export function rustPage({ modules, cargo }) {
  const groups = modules.map((m) => ({
    title: m.modulePath.split("::").slice(0, -1).join("::"),
    links: [{ id: slug(m.modulePath), label: m.name }],
  }));
  const merged = [];
  for (const g of groups) {
    const existing = merged.find((x) => x.title === g.title);
    if (existing) existing.links.push(...g.links);
    else merged.push(g);
  }
  const body = `
${breadcrumbs([{ label: "Languages", href: url("languages/") }, { label: "Rust" }])}
${pageHeader({ eyebrow: "Language", title: "Rust", lead: `<code>${esc(cargo.name)}</code> v${esc(cargo.version)} — ${esc(cargo.description)}`, actions: `<a class="button button--ghost" href="${treeUrl("languages/rust/core")}">Source</a>` })}
<div class="layout-docs">
  ${toc(merged)}
  <div>
    ${modules
      .map(
        (m) =>
          `<section id="${slug(m.modulePath)}" aria-labelledby="${slug(m.modulePath)}-h"><h2 id="${slug(m.modulePath)}-h"><code>${esc(m.modulePath)}</code></h2>${m.items
            .map(
              (i) =>
                `<article class="api-item"><h3>${esc(i.name)} ${badge(i.kind, "accent")}<a class="src" href="${sourceUrl(m.file, i.line)}">source</a></h3>${i.summary ? `<p>${esc(i.summary)}</p>` : ""}<pre class="signature"><code>pub ${esc(i.signature)}</code></pre></article>`,
            )
            .join("")}</section>`,
      )
      .join("\n")}
  </div>
</div>`;
  return { title: "Rust", description: "Rust core crate overview.", active: "languages", body };
}

export function readTypeScriptReadme() {
  return renderMarkdown(
    read(join(repoRoot, "languages/typescript/README.md")).replace(/^# .*\n/, ""),
    "languages/typescript",
  );
}

export function readCargo() {
  const text = read(join(repoRoot, "languages/rust/core/Cargo.toml"));
  const get = (k) => text.match(new RegExp(`^${k}\\s*=\\s*"(.*)"`, "m"))?.[1] ?? "";
  return { name: get("name"), version: get("version"), description: get("description") };
}
