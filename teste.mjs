import { chromium } from "playwright-core";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const out = "evidencias/";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: process.env.CHANNEL || "chrome" });
const t = await b.newPage({ reducedMotion: "reduce" });
const errors = [],
  report = {};
t.on("pageerror", (e) => errors.push(e.message));
const go = async (f = "index.html") =>
  t.goto(pathToFileURL(process.cwd() + "/").href + f);
t.setDefaultTimeout(6000);
t.setDefaultNavigationTimeout(45000);
try {
  await go();
  await t.screenshot({ path: out + "depois.png" });
  for (const f of fs.readdirSync(".").filter((f) => f.endsWith(".html"))) {
    await go(f);
    for (const width of [
      320, 375, 390, 768, 1024, 1280, 1366, 1440, 1920, 2560,
    ]) {
      await t.setViewportSize({ width, height: width === 768 ? 1024 : 800 });
      if (
        await t.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        errors.push(f + " " + width);
      if (width === 375 && f === "index.html")
        await t.screenshot({ path: out + "celular.png" });
    }
  }
  console.log("layout", errors);
  await t.setViewportSize({ width: 1280, height: 780 });
  await go();
  for (const q of [
    "Minha etiqueta não saiu",
    "Como separar um pedido",
    "Produto não encontrado",
    "Motoboy não passou",
    "Pedido atrasado",
    "Emitir nota fiscal",
    "Produto faltando",
    "Como devolver",
    "Impressora não funciona",
    "Divergência de estoque",
    "canceldaos",
    "xyzqqz",
    "contas",
  ]) {
    await t.fill("#busca", q);
    report[q] = await t
      .locator("#resultados li")
      .evaluateAll((els) =>
        els.slice(0, 2).map((e) => e.innerText.trim().slice(0, 70)),
      );
  }
  for (const [q, rows] of Object.entries(report))
    assert.equal(rows.length > 0, q !== "xyzqqz", q);
  assert.match(report["Impressora não funciona"][0], /Em revisão/);
  assert.match(report["Motoboy não passou"][0], /coleta/);
  await t.fill("#busca", "impressora não funciona");
  assert.equal(await t.locator("#resultados a").count(), 0);
  console.log("buscas ok");
  await t.click("#limpar-busca");
  await t.click(".refine summary");
  await t.selectOption("#local", "sp");
  await t.selectOption("#canal", "Tiny");
  assert.ok(await t.locator("#resultados a").count());
  await t.click("#limpar-busca");
  await t.click(".routine-catalog > summary");
  await t.click("#etapa-pedidos summary");
  assert.equal(await t.locator(".favorite-star").count(), 0);
  await go("informacoes-basicas.html");
  const fav = t.locator('[data-favorite="informacoes-basicas.html#contas-da-operacao"]');
  await fav.click();
  assert.equal(await t.locator("details.step[open]").count(), 0);
  assert.equal(await t.locator(".step-body .favorite-star").count(), 0);
  await go();
  await t.reload();
  assert.equal(await t.locator("#favoritos-lista a").count(), 1);
  await t.click("#favoritos-lista a");
  await t.waitForSelector("#contas-da-operacao");
  await fav.click();
  await go();
  assert.equal(await t.locator("#favoritos-lista a").count(), 0);
  await t.keyboard.press("Control+k");
  await t.waitForSelector("dialog[open]");
  await t.keyboard.press("ArrowDown");
  await t.keyboard.press("Escape");
  assert.equal(await t.locator("dialog[open]").count(), 0);
  await t.click(".theme-switch");
  await t.reload();
  assert.equal(await t.getAttribute("html", "data-theme"), "dark");
  await t.screenshot({ path: out + "escuro.png" });
  await t.click('[aria-label="Recolher barra lateral"]');
  await t.click('[aria-label="Expandir barra lateral"]');
  await go("tiny.html#separacao-tiny");
  await t.locator("details[open] .print-link").first().click();
  await t.click("[data-zoom-in]");
  assert.equal(await t.innerText("output"), "150%");
  await t.click("[data-zoom-out]");
  await t.keyboard.press("Escape");
  await t.waitForSelector("dialog[open]", { state: "hidden" });
  await t.evaluate(() => scrollTo(0, 700));
  await t.waitForTimeout(250);
  const y = await t.evaluate(() => scrollY);
  await t.reload();
  await t.waitForSelector("details[open] #separacao-tiny");
  await t.waitForTimeout(300);
  console.log(
    "leitura",
    y,
    await t.evaluate(() => [
      scrollY,
      sessionStorage.getItem("guia:leitura:" + location.pathname),
    ]),
  );
  assert.ok(
    y > 0 && Math.abs((await t.evaluate(() => scrollY)) - y) < 35,
    "posição da leitura",
  );
  await t.route("**/menu-separacao.png", (r) => r.abort());
  await t.reload();
  await t.locator('a[href$="menu-separacao.png"]').first().click();
  await t
    .getByText("Não foi possível carregar a imagem.", { exact: false })
    .waitFor();
  await t.keyboard.press("Escape");
  await t.unroute("**/menu-separacao.png");
  await t.setViewportSize({ width: 375, height: 800 });
  await t.click(".menu-trigger");
  await t.click('.guide-navigation a[href="informacoes-basicas.html"]');
  await t.waitForURL("**/informacoes-basicas.html");
  await go("horarios.html");
  await t.setViewportSize({ width: 768, height: 1024 });
  await t.keyboard.press("Control+k");
  await t.fill(".palette input", "cancelados");
  await t.keyboard.press("Enter");
  await t.waitForSelector("#cancelados");
  console.log("jornadas ok");
  await t.clock.install({ time: new Date("2026-12-19T13:00:00Z") });
  await go("horarios.html");
  assert.match(await t.innerText("[data-next-schedule]"), /semana/);
  await t.clock.fastForward(48 * 3600000);
  assert.match(await t.innerText("[data-next-schedule]"), /11h30/);
  await t.clock.fastForward(91 * 60000);
  assert.match(await t.innerText("[data-next-schedule]"), /12h05/);
  console.log("horários ok");
  for (const mode of ["dark", "light"])
    for (const f of [
      "index.html",
      "tiny.html#separacao-tiny",
      "horarios.html",
    ]) {
      await t.evaluate(
        (mode) => localStorage.setItem("barganhamix-tema", mode),
        mode,
      );
      await go(f);
      await t.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const audit = await t.evaluate(async () =>
        (await axe.run()).violations.map((x) => [
          x.id,
          x.nodes.length,
          x.nodes[0].target,
        ]),
      );
      console.log(mode, f, JSON.stringify(audit));
      if (audit.length) errors.push([mode, f, audit]);
    }
  const plain = await b.newPage({ javaScriptEnabled: false });
  await plain.goto(pathToFileURL(process.cwd() + "/index.html").href);
  await plain.click(".routine-catalog > summary");
  await plain.click("#etapa-pedidos summary");
  await plain.locator("#etapa-pedidos a").first().click();
  assert.match(plain.url(), /informacoes-basicas.html#/);
  await t.addInitScript(() => {
    for (const k of ["localStorage", "sessionStorage"])
      Object.defineProperty(window, k, {
        get() {
          throw Error("disabled");
        },
      });
  });
  await t.route("**/catalogo.js", (route) => route.abort());
  await go();
  await t.fill("#busca", "contas");
  assert.ok(await t.locator("#resultados a").count());
  console.log("fallback ok", errors);
  assert.deepEqual(errors, []);
} finally {
  fs.writeFileSync(out + "busca.json", JSON.stringify(report, null, 2));
  await b.close();
}
