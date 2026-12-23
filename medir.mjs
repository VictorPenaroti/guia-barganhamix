import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const root of ["evidencias/base/", "./"])
    for (const f of ["index.html", "tiny.html"]) {
      const t = await b.newPage({ reducedMotion: "reduce" });
      const requests = new Set();
      t.on("request", (r) => {
        if (r.url().startsWith("file:") && r.resourceType() !== "document")
          requests.add(r.url());
      });
      await t.addInitScript(() => {
        window.lab = { cls: 0, blocking: 0 };
        for (const type of [
          "largest-contentful-paint",
          "layout-shift",
          "longtask",
        ])
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (type === "largest-contentful-paint") lab.lcp = e.startTime;
              if (type === "layout-shift" && !e.hadRecentInput)
                lab.cls += e.value;
              if (type === "longtask")
                lab.blocking += Math.max(0, e.duration - 50);
            }
          }).observe({ type, buffered: true });
      });
      await t.goto(pathToFileURL(process.cwd() + "/" + root + f).href);
      await t.waitForTimeout(1300);
      const result = await t.evaluate(() => ({
        ...lab,
        fcp: performance.getEntriesByName("first-contentful-paint")[0]
          ?.startTime,
        load: performance.getEntriesByType("navigation")[0].loadEventEnd,
        resources: performance.getEntriesByType("resource").map((x) => x.name),
      }));
      const assets = [...requests]
        .map((u) => decodeURIComponent(new URL(u).pathname.slice(1)))
        .filter((p) => fs.existsSync(p));
      console.log(
        root,
        f,
        JSON.stringify({
          ...result,
          resources: assets.length,
          bytes: assets.reduce(
            (n, p) => n + fs.statSync(p).size,
            fs.statSync(root + f).size,
          ),
          js: assets
            .filter((p) => p.endsWith(".js"))
            .reduce((n, p) => n + fs.statSync(p).size, 0),
        }),
      );
      await t.close();
    }
} finally {
  await b.close();
}
