// Local stand-in for Vercel: serves public/ as static files and routes
// /api/<name> to api/<name>.js with the req.query / res.status().json() helpers
// Vercel's Node runtime provides. Production on Vercel does not use this file.
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");
const apiDir = path.join(root, "api");
const port = Number(process.env.PORT) || 3000;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

function addVercelHelpers(req, res, url) {
  req.query = Object.fromEntries(url.searchParams);
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(body));
    return res;
  };
}

function handleApi(req, res, url) {
  const name = url.pathname.slice("/api/".length);
  if (!/^[a-z0-9-]+$/i.test(name)) return notFound(res);
  const file = path.join(apiDir, `${name}.js`);
  if (!fs.existsSync(file)) return notFound(res);
  delete require.cache[require.resolve(file)];
  addVercelHelpers(req, res, url);
  try {
    require(file)(req, res);
  } catch (error) {
    console.error(error);
    res.statusCode = 500;
    res.end("Internal Server Error");
  }
}

function handleStatic(res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith("/")) pathname += "index.html";
  const file = path.normalize(path.join(publicDir, pathname));
  if (!file.startsWith(publicDir + path.sep)) return notFound(res);
  fs.readFile(file, (error, data) => {
    if (error) return notFound(res);
    res.setHeader("Content-Type", contentTypes[path.extname(file)] || "application/octet-stream");
    res.end(data);
  });
}

function notFound(res) {
  res.statusCode = 404;
  res.end("Not Found");
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) return handleApi(req, res, url);
    handleStatic(res, url);
  })
  .listen(port, "0.0.0.0", () => {
    console.log(`CodeStart dev server on http://localhost:${port}`);
  });
