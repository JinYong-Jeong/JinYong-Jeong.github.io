import { createReadStream, statSync } from "node:fs";
import { resolve } from "node:path";
import { pipeline } from "node:stream";
import { localPrefix, personaFiles } from "../src/config/models.ts";

// Keep the private weights out of the project's root, public/, dist/ and Vite's asset graph.
// The endpoint is available to same-origin browser requests over loopback only.
export function localPersona(directory = resolve("../private-models")) {
  const files = new Map(personaFiles.map(({name, bytes}) => [localPrefix + name, {path: resolve(directory, name), bytes}]));
  const exists = ({path, bytes}) => statSync(path, { throwIfNoEntry: false })?.size === bytes;
  function configure(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url?.startsWith(localPrefix)) return next();
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
      const host = req.headers.host;
      if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress) ||
          !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
          req.headers["sec-fetch-site"] !== "same-origin" ||
          req.headers["x-local-persona"] !== "1" ||
          (req.headers.origin && req.headers.origin !== "http://" + host)) {
        res.writeHead(403).end();
        return;
      }
      if (req.url === localPrefix + "available" && req.method === "HEAD") {
        res.writeHead(204, { "X-Persona-Ready": [...files.values()].every(exists) ? "1" : "0" }).end();
        return;
      }
      const file = files.get(req.url);
      if (req.method !== "GET" || !file || !exists(file)) {
        res.writeHead(404).end();
        return;
      }
      const range = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range ?? "");
      const start = Number(range?.[1]);
      const end = Number(range?.[2]);
      if (!range || start > end || end >= file.bytes) {
        res.writeHead(416).end();
        return;
      }
      res.writeHead(206, {
        "Content-Length": end - start + 1, "Content-Type": "application/octet-stream",
        "Content-Range": `bytes ${start}-${end}/${file.bytes}`,
      });
      pipeline(createReadStream(file.path, { start, end }), res, () => {});
    });
  }
  return { name: "local-persona", apply: "serve", configureServer: configure, configurePreviewServer: configure };
}

// Astro's static preview omits user Vite plugins. Use vite preview --config scripts/persona-preview.mjs.
export default { plugins: [localPersona()], preview: { host: "127.0.0.1" } };
