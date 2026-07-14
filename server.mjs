import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(".");
const port = Number(process.env.PORT || 5177);
const host = process.env.HOST || "127.0.0.1";
const configPath = resolve(join(root, "config", "app.config.json"));
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function readConfig() {
  const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, "utf8")) : {};
  return {
    backendBaseUrl: process.env.VISTA_BACKEND_URL || config.backendBaseUrl || "http://127.0.0.1:8000",
    endpoints: {
      touch: "/",
      runLoop: "/",
      experiment: "/api/experiments/{dataset}",
      ...(config.endpoints || {})
    }
  };
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function backendUrl(path) {
  const config = readConfig();
  return new URL(path, config.backendBaseUrl).toString();
}

async function proxyJson(req, res, targetPath, method = req.method || "GET") {
  try {
    const body = method === "GET" || method === "HEAD" ? undefined : await readRequestBody(req);
    const response = await fetch(backendUrl(targetPath), {
      method,
      headers: {
        "Content-Type": req.headers["content-type"] || "application/json"
      },
      body
    });
    const text = await response.text();
    res.writeHead(response.status, {
      "Content-Type": response.headers.get("content-type") || "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(text);
  } catch (error) {
    sendJson(res, 502, {
      ok: false,
      error: error.message,
      backendBaseUrl: readConfig().backendBaseUrl
    });
  }
}

function resolvePath(url) {
  const pathname = decodeURIComponent(new URL(url, `http://${host}:${port}`).pathname);
  const requested = normalize(pathname === "/" ? "/index.html" : pathname);
  const file = resolve(join(root, requested));
  if (!file.startsWith(root)) return null;
  if (!existsSync(file)) return null;
  if (!statSync(file).isFile()) return null;
  return file;
}

createServer(async (req, res) => {
  const requestUrl = new URL(req.url || "/", `http://${host}:${port}`);
  const appConfig = readConfig();

  if (requestUrl.pathname === "/ui-api/touch") {
    const start = Date.now();
    try {
      const response = await fetch(backendUrl(appConfig.endpoints.touch), { method: "GET" });
      sendJson(res, response.ok ? 200 : 502, {
        ok: response.ok,
        status: response.status,
        backendBaseUrl: appConfig.backendBaseUrl,
        elapsedMs: Date.now() - start
      });
    } catch (error) {
      sendJson(res, 502, {
        ok: false,
        error: error.message,
        backendBaseUrl: appConfig.backendBaseUrl,
        elapsedMs: Date.now() - start
      });
    }
    return;
  }

  if (requestUrl.pathname === "/ui-api/run-loop" && req.method === "POST") {
    await proxyJson(req, res, appConfig.endpoints.runLoop, "POST");
    return;
  }

  if (requestUrl.pathname.startsWith("/ui-api/experiments/") && req.method === "GET") {
    const dataset = decodeURIComponent(requestUrl.pathname.split("/").pop() || "");
    const targetPath = appConfig.endpoints.experiment.replace("{dataset}", encodeURIComponent(dataset));
    await proxyJson(req, res, targetPath, "GET");
    return;
  }

  const file = resolvePath(req.url || "/");
  if (!file) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  res.writeHead(200, {
    "Content-Type": types[extname(file)] || "application/octet-stream",
    "Cache-Control": "no-store"
  });
  createReadStream(file).pipe(res);
}).listen(port, host, () => {
  console.log(`VISTA UI running at http://${host}:${port}/`);
});
