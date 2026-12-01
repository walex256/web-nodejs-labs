import { stat } from "node:fs/promises";
import path from "node:path";

const nginxTasks = /^(?:lab2\/task[1-5]|lab3\/task[1-3]|lab5\/task8)(?:\/|$)/;

export default async function staticLabs(app) {
  const root = process.env.STATIC_LABS_ROOT ??
    path.resolve(import.meta.dirname, "../../../web-static-labs/html");
  const nginx = (process.env.STATIC_LABS_URL || "http://localhost:8080").replace(/\/+$/, "");

  for (const url of ["/static", "/static/", "/static/index.html"]) {
    app.get(url, async (_, reply) => reply.redirect("/"));
  }
  app.get("/static/*", async (request, reply) => {
    const relative = request.params["*"];
    const parts = relative.split("/");
    if (!/^(?:lab[1-6]|css)(?:\/|$)/.test(relative) ||
        parts.some(part => part.startsWith(".") || /[\\%]/.test(part))) {
      return reply.callNotFound();
    }

    const target = relative.split("/").map(encodeURIComponent).join("/");
    // Эти задания используют авторизацию, запреты, редиректы и прокси Nginx.
    if (process.env.STATIC_LABS_URL || nginxTasks.test(relative)) {
      return reply.redirect(nginx + "/" + target);
    }

    const file = path.join(root, relative);
    const entry = await stat(file).catch(error => {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
      throw error;
    });
    if (!entry) {
      if (/^lab[1-6]\/?$/.test(relative)) return reply.redirect(nginx + "/" + target);
      return reply.callNotFound();
    }
    if (entry.isDirectory() && !relative.endsWith("/")) {
      return reply.redirect("/static/" + target + "/");
    }
    return reply.sendFile(entry.isDirectory() ? target + "index.html" : target, root);
  });
}
