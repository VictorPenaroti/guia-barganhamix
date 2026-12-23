import fs from "node:fs";
import { parse } from "parse5";
import assert from "node:assert/strict";
const read = (f) => fs.readFileSync(f, "utf8").replaceAll("\r", "");
const pages = fs.readdirSync(".").filter((f) => f.endsWith(".html"));
const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value;
function* walk(n) {
  yield n;
  for (const child of n.childNodes || []) yield* walk(child);
}
const text = (n) =>
  [...walk(n)]
    .map((x) => x.value || "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
const dom = Object.fromEntries(
  pages.map((f) => [f, [...walk(parse(read(f)))]]),
);
const find = (f, id) => dom[f]?.find((n) => attr(n, "id") === id);
const errors = [];
for (const [f, nodes] of Object.entries(dom)) {
  const ids = new Set();
  for (const n of nodes) {
    const id = attr(n, "id");
    if (id && ids.has(id)) errors.push(f + " id repetido " + id);
    if (id) ids.add(id);
    const url = attr(n, "href") || attr(n, "src");
    if (!url || /^(https?:|mailto:|data:)/.test(url)) continue;
    const [path, hash] = url.split("#"),
      file =
        decodeURIComponent(path.split("?")[0]).replace(
          "/guia-barganhamix/",
          "",
        ) || f;
    if (
      (file !== "catalogo.js" && !fs.existsSync(file)) ||
      (hash && !find(file, decodeURIComponent(hash)))
    )
      errors.push(f + " → " + url);
  }
}
const catalog = {};
const processes = {};
for (const a of dom["index.html"].filter(
  (n) => n.tagName === "a" && attr(n, "class")?.includes("procedure-row"),
)) {
  const href = attr(a, "href"),
    [file, id] = href.split("#");
  let stage = a;
  while (stage && stage.tagName !== "details") stage = stage.parentNode;
  const row = a.parentNode;
  const review = attr(stage || {}, "data-paused") !== undefined &&
    attr(row, "data-approved") === undefined;
  const title = text(
    [...walk(a)].find((n) => attr(n, "class") === "procedure-name"),
  );
  const target = id
    ? find(file, id)
    : dom[file]?.find((n) => n.tagName === "main");
  if (!target) continue;
  // Cada favorito novo representa uma aba inteira, mesmo com vários subtópicos.
  let body = target;
  while (body && !attr(body, "class")?.split(" ").includes("step-body"))
    body = body.parentNode;
  if (body && attr(body, "id")) {
    const url = file + "#" + attr(body, "id");
    processes[url] ??= { links: [] };
    processes[url].links.push(href);
  }
  let scope = target;
  if (/^h[2-5]$/.test(target.tagName)) {
    const siblings = target.parentNode.childNodes;
    const part = siblings.slice(siblings.indexOf(target) + 1);
    const stop = part.findIndex((n) => /^h[2-5]$/.test(n.tagName));
    scope = {
      childNodes: [target, ...(stop < 0 ? part : part.slice(0, stop))],
    };
  }
  catalog[href] = {
    title,
    review,
    warehouse: attr(row, "data-warehouse"),
    keywords: attr(row, "data-keywords"),
    terms: review
      ? ""
      : [
          ...new Set(
            text(scope)
              .toLowerCase()
              .match(/[\p{L}]+/gu),
          ),
        ].join(" "),
  };
}
// Todas as abas dos tutoriais podem ser salvas, mesmo sem item no diretório.
for (const [file, nodes] of Object.entries(dom)) {
  for (const body of nodes) {
    const id = attr(body, "id");
    if (!id || !attr(body, "class")?.split(/\s+/).includes("step-body")) continue;
    const summary = body.parentNode.childNodes?.find(n => n.tagName === "summary");
    if (!summary) continue;
    const url = file + "#" + id;
    const label = summary.childNodes.filter(n =>
      attr(n, "aria-hidden") !== "true" &&
      !attr(n, "class")?.split(/\s+/).some(c => c === "step-number" || c === "review-tag")
    );
    const title = label.map(text).filter(Boolean).join(" ");
    processes[url] = { title, links: processes[url]?.links ?? [] };
  }
}
for (const n of dom["horarios.html"].filter((n) => attr(n, "data-event"))) {
  const time = [...walk(n)].find((x) => x.tagName === "time");
  assert.equal(attr(time, "datetime"), attr(n, "data-event"));
  assert.equal(text(time), attr(n, "data-event").replace(":", "h"));
}
const schedule = dom["horarios.html"]
  .filter((n) => attr(n, "data-event"))
  .map((n) => ({
    time: attr(n, "data-event"),
    label: attr(n, "data-short"),
    key: attr(n, "data-key"),
  }));
assert(
  schedule.length &&
    schedule.every(
      (e) => e.label && e.key && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time),
    ) &&
    new Set(schedule.map((e) => e.key)).size === schedule.length,
);
let html = read("index.html");
for (const { time, key, label } of schedule) {
  const re = new RegExp('<a id="hora-' + key + '"[^>]*>.*?</a>');
  assert(re.test(html));
  html = html.replace(re, (old) =>
    old
      .replace(/data-event="[^"]+"/, 'data-event="' + time + '"')
      .replace(
        /<strong>.*<\/span>/,
        "<strong>" +
          time.replace(":", "h") +
          "</strong><span>" +
          label +
          "</span>",
      ),
  );
}
assert.equal((html.match(/data-event=/g) || []).length, schedule.length);
fs.writeFileSync("index.html", html);
fs.writeFileSync(
  "catalogo.js",
  "window.catalogo = " +
    JSON.stringify(catalog, null, 2) +
    ";\nwindow.processos = " +
    JSON.stringify(processes, null, 2) +
    ";\n",
);
console.log(
  pages.length,
  "páginas",
  Object.keys(catalog).length,
  "destinos",
  errors,
);
if (errors.length) process.exitCode = 1;

// Status também deve aparecer sem JS e em links diretos.
for (const f of pages) {
  const items = Object.entries(catalog).filter(
    ([href]) => href.split("#")[0] === f,
  );
  if (!items.length) continue;
  const note = items.every(([, item]) => item.review)
    ? "Em revisão. Aguarde a validação da equipe antes de usar estas instruções."
    : "Esta página contém tópicos em revisão. Confirme as instruções sinalizadas com a equipe.";
  const main = dom[f].find((node) => node.tagName === "main");
  const warning = main && attr(main, "data-hide-review-note") === undefined &&
    items.some(([, item]) => item.review)
    ? '\n    <p class="review-note" data-editorial>' + note + "</p>"
    : "";
  const source = read(f).replace(
    /\n    <p class="review-note" data-editorial>.*?<\/p>/,
    "",
  );
  fs.writeFileSync(
    f,
    source.replace(/<main[^>]*>/, (m) => m + warning),
  );
}
