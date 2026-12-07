import express from "express";
import { resolve } from "node:path";
import { seoPages } from "../src/seo/pages.js";

// Use the same clean URLs as the sitemap, without Express's directory redirects.
export function serveFrontend(app, directory = "dist") {
  const root = resolve(directory);
  app.use((req, res, next) => {
    if (!["GET", "HEAD"].includes(req.method)) return next();
    const path = req.path;
    const canonical = path.replace(/\/index\.html$/, "").replace(/\/+$/, "") || "/";
    if (!Object.hasOwn(seoPages, canonical)) return next();
    if (path !== canonical) {
      const query = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";
      return res.redirect(308, canonical + query);
    }
    return res.sendFile(resolve(root, `.${canonical}/index.html`));
  });
  app.use(express.static(root, { redirect: false, index: false }));
  app.get("/{*path}", (_req, res) => res.status(404).sendFile(resolve(root, "404.html")));
}
