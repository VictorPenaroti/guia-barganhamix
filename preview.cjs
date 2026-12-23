const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");

const root = fs.realpathSync(process.argv[2]);
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  try {
    const pathname = decodeURIComponent(
      new URL(req.url, "http://127.0.0.1").pathname,
    );
    const relative =
      pathname === "/"
        ? "index.html"
        : pathname.slice(1).replace(/^guia-barganhamix\//, "");
    const type = mimeTypes[path.extname(relative).toLowerCase()];
    if (!type || (relative.includes("/") && !relative.startsWith("imagens/"))) {
      res.writeHead(404).end();
      return;
    }
    const file = await fsp.realpath(path.resolve(root, relative));
    if (!file.startsWith(root + path.sep) || !(await fsp.stat(file)).isFile()) {
      res.writeHead(404).end();
      return;
    }
    const body = req.method === "HEAD" ? undefined : await fsp.readFile(file);
    res
      .writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(4190, "127.0.0.1");
