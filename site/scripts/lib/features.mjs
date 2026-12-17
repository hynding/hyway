import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { badge, pageHeader } from "./layout.mjs";
import { esc, read, repoRel, repoRoot, slug, sourceUrl, walk } from "./util.mjs";

const FEATURES_DIR = join(repoRoot, "features");

/** Every TypeScript cucumber suite: the library, plus each game that has a cucumber config. */
function typeScriptSuiteDirs() {
  const gameSuites = walk(join(repoRoot, "games"), (f) =>
    f.endsWith("/typescript/cucumber.yaml"),
  ).map((file) => dirname(file));
  return [join(repoRoot, "languages/typescript"), ...gameSuites];
}

/** Run one TypeScript cucumber suite and return its JSON report (cucumber's own results). */
function runCucumber(suiteDir) {
  const out = join(mkdtempSync(join(tmpdir(), "hyway-cucumber-")), "report.json");
  try {
    execFileSync("npx", ["cucumber-js", "--format", `json:${out}`], {
      cwd: suiteDir,
      stdio: "pipe",
    });
  } catch (error) {
    // A failing scenario still produces a report; surface it on the site instead of aborting.
    console.warn(
      `cucumber-js reported failures in ${repoRel(suiteDir)}:\n` +
        (error.stdout?.toString() ?? "").split("\n").slice(-12).join("\n"),
    );
  }
  return existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : [];
}

/** Minimal Gherkin reader for features cucumber-js does not run (tagged @rust but not @typescript). */
function parseGherkin(text, uri) {
  const feature = { uri, name: "", description: "", tags: [], elements: [] };
  let tags = [];
  let current = null;
  const desc = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("@")) {
      tags = line.split(/\s+/).map((t) => ({ name: t }));
      continue;
    }
    const kw = line.match(/^(Feature|Scenario Outline|Scenario|Background):\s*(.*)$/);
    if (kw) {
      if (kw[1] === "Feature") {
        feature.name = kw[2];
        feature.tags = tags;
      } else {
        current = { keyword: kw[1], name: kw[2], tags, steps: [] };
        feature.elements.push(current);
      }
      tags = [];
      continue;
    }
    const step = line.match(/^(Given|When|Then|And|But)\s+(.*)$/);
    if (step && current) {
      current.steps.push({ keyword: step[1] + " ", name: step[2], result: { status: "unrun" } });
      continue;
    }
    if (!current) desc.push(line);
  }
  feature.description = desc.join(" ");
  return feature;
}

const scenarioStatus = (el) => {
  const statuses = el.steps.map((s) => s.result?.status ?? "undefined");
  if (statuses.every((s) => s === "unrun")) return "unrun";
  if (statuses.includes("failed")) return "failed";
  if (statuses.every((s) => s === "passed")) return "passed";
  return "pending";
};

export function collectFeatures() {
  const report = typeScriptSuiteDirs().flatMap(runCucumber);
  const byUri = new Map(report.map((f) => [f.uri.replace(/^.*features\//, "features/"), f]));
  const features = [];
  for (const file of walk(FEATURES_DIR, (f) => f.endsWith(".feature"))) {
    const uri = repoRel(file);
    const ran = byUri.get(uri);
    const feature = ran ?? parseGherkin(read(file), uri);
    const scenarios = (feature.elements ?? [])
      .filter((e) => e.type !== "background")
      .map((el) => ({
        name: el.name,
        tags: (el.tags ?? []).map((t) => t.name),
        steps: el.steps.map((s) => ({
          keyword: s.keyword.trim(),
          name: s.name,
          status: s.result?.status ?? "undefined",
          duration: s.result?.duration ?? 0,
          error: s.result?.error_message,
        })),
        status: scenarioStatus(el),
      }));
    const tags = (feature.tags ?? []).map((t) => t.name);
    features.push({
      id: slug(feature.name),
      name: feature.name,
      description: feature.description?.trim() ?? "",
      uri,
      tags,
      executed: Boolean(ran),
      scenarios,
    });
  }
  return features;
}

export function featureStats(features) {
  const scenarios = features.flatMap((f) => f.scenarios);
  const steps = scenarios.flatMap((s) => s.steps);
  return {
    features: features.length,
    scenarios: scenarios.length,
    steps: steps.length,
    passed: scenarios.filter((s) => s.status === "passed").length,
    failed: scenarios.filter((s) => s.status === "failed").length,
    unrun: scenarios.filter((s) => s.status === "unrun").length,
  };
}

const tone = { passed: "success", failed: "danger", unrun: "neutral", pending: "warning" };
const statusLabel = {
  passed: "Passed",
  failed: "Failed",
  unrun: "Runs in Rust",
  pending: "Pending",
};
const ms = (ns) => (ns ? `${(ns / 1e6).toFixed(ns < 1e7 ? 2 : 0)} ms` : "");
const stepsHtml = (steps) =>
  `<ol class="steps">${steps
    .map(
      (s) =>
        `<li><span class="status status--${esc(s.status)}" title="${esc(s.status)}"></span><span class="kw">${esc(s.keyword)}</span><span>${esc(s.name)}</span><span class="dur">${ms(s.duration)}</span></li>${s.error ? `<li><pre class="err">${esc(s.error)}</pre></li>` : ""}`,
    )
    .join("")}</ol>`;

export function featuresPage(features) {
  const stats = featureStats(features);
  const ranScenarios = stats.passed + stats.failed;
  const pct = ranScenarios ? Math.round((stats.passed / ranScenarios) * 100) : 0;
  const cards = features
    .map((f) => {
      const passed = f.scenarios.filter((s) => s.status === "passed").length;
      const failed = f.scenarios.filter((s) => s.status === "failed").length;
      const overall = failed ? "failed" : f.executed ? "passed" : "unrun";
      return `
<section class="feature" id="${f.id}" aria-labelledby="${f.id}-title" data-filter-group>
  <header class="feature__header">
    <span class="status status--${overall}"></span>
    <h2 id="${f.id}-title">${esc(f.name)}</h2>
    ${f.tags.map((t) => badge(t.replace(/^@/, ""), "accent")).join("")}
    <div class="badges">
      ${badge(`${f.scenarios.length} scenario${f.scenarios.length === 1 ? "" : "s"}`)}
      ${f.executed ? badge(`${passed} passed`, "success") : badge("Rust suite", "neutral")}
      ${failed ? badge(`${failed} failed`, "danger") : ""}
      <a href="${sourceUrl(f.uri)}">source</a>
    </div>
  </header>
  <div class="feature__body">
    ${f.description ? `<p>${esc(f.description)}</p>` : ""}
    ${f.scenarios
      .map(
        (
          s,
        ) => `<details class="scenario" data-filter-item data-status="${s.status}"${s.status === "failed" ? " open" : ""}>
      <summary><span class="status status--${s.status}"></span><span class="scenario__name">${esc(s.name)}</span>${badge(statusLabel[s.status], tone[s.status])}</summary>
      ${stepsHtml(s.steps)}
    </details>`,
      )
      .join("")}
  </div>
</section>`;
    })
    .join("\n");

  const body = `
${pageHeader({
  eyebrow: "Features",
  title: "Behaviour, specified and verified",
  lead: `Every feature is a Gherkin spec in <a href="${sourceUrl("features")}"><code>features/</code></a>. The results below come from running the real cucumber-js suite while this site is built.`,
})}
<div class="summary-bar" role="status">
  <strong>${pct}% passing</strong>
  <div class="meter" aria-hidden="true"><span style="width:${pct}%"></span></div>
  <span>${stats.passed}/${ranScenarios} executed scenarios</span>
  ${stats.unrun ? `<span class="badge">${stats.unrun} Rust-only</span>` : ""}
  ${stats.failed ? `<span class="badge badge--danger">${stats.failed} failing</span>` : ""}
</div>
<div class="toolbar" role="search">
  <input type="search" placeholder="Filter scenarios…" aria-label="Filter scenarios" data-filter-search>
  <button class="button button--ghost" type="button" data-filter-status="all" aria-pressed="true">All</button>
  <button class="button button--ghost" type="button" data-filter-status="passed" aria-pressed="false">Passed</button>
  <button class="button button--ghost" type="button" data-filter-status="failed" aria-pressed="false">Failed</button>
  <button class="button button--ghost" type="button" data-filter-status="unrun" aria-pressed="false">Rust-only</button>
</div>
${cards}`;
  return {
    title: "Features",
    description: "Cucumber results for every hyway feature.",
    active: "features",
    body,
  };
}
