import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
};

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || host}`);
  let pathname = decodeURIComponent(url.pathname);

  if (pathname === "/") pathname = "/index.html";

  const filePath = normalize(join(root, pathname));

  if (!filePath.startsWith(root + sep) && filePath !== root) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  let finalPath = filePath;

  if (existsSync(finalPath) && statSync(finalPath).isDirectory()) {
    finalPath = join(finalPath, "index.html");
  }

  if (!existsSync(finalPath) || !statSync(finalPath).isFile()) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(
      '<!doctype html><meta charset="utf-8"><title>404</title><body style="font-family:system-ui;background:#06080b;color:#f1f5f8;padding:40px"><h1>404</h1><p>Страница не найдена.</p><p><a style="color:#c6ff4a" href="/">На главную</a></p></body>'
    );
    return;
  }

  const type = mime[extname(finalPath).toLowerCase()] || "application/octet-stream";
  res.writeHead(200, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  createReadStream(finalPath).pipe(res);
});

server.listen(port, host, () => {
  console.log(`PhotoQualy landing: http://${host}:${port}`);
});
