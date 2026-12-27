import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export default function offline() {
  let root;
  return {
    name: "mentalhub-offline",
    apply: "build",
    configResolved(config) { root = config.publicDir; },
    generateBundle(_, bundle) {
      const files = new Map();
      for (const [name, item] of Object.entries(bundle)) {
        if (!name.endsWith(".wasm") && name !== "sw.js")
          files.set(name, item.type === "chunk" ? item.code : item.source);
      }
      function visit(dir, prefix = "") {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const name = prefix + entry.name;
          if (entry.isDirectory()) visit(join(dir, entry.name), name + "/");
          else if (/\.(png|svg|webmanifest)$/i.test(name))
            files.set(name, readFileSync(join(dir, entry.name)));
        }
      }
      visit(root);
      const hash = createHash("sha256");
      for (const [name, content] of [...files].sort(([a], [b]) => a.localeCompare(b)))
        hash.update(name).update(content);
      const cache = "mentalhub-app-" + hash.digest("hex").slice(0, 16);
      const urls = ["/", ...[...files.keys()].map(name => "/" + name)];
      this.emitFile({ type: "asset", fileName: "sw.js", source: `
const CACHE = ${JSON.stringify(cache)};
const URLS = ${JSON.stringify(urls)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS)));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("mentalhub-app-") && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const hit = await cache.match(request, { ignoreSearch: true });
      if (hit) return hit;
      if (request.mode === "navigate") return (await cache.match("/index.html")) || fetch(request);
      return fetch(request);
    }));
  } else if (["https://fonts.googleapis.com", "https://fonts.gstatic.com"].includes(url.origin)) {
    event.respondWith(caches.open("mentalhub-fonts-v1").then(async cache => {
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
      return response;
    }));
  }
});
` });
    },
  };
}
