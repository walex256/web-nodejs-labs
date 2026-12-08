import { readFile } from "node:fs/promises";
import * as shop from "../../services/lab10/shop.service.js";
import * as schedule from "../../services/lab10/schedule.service.js";
import { databaseErrorMessage } from "../../services/lab9/init.service.js";
import { category, idParams, object, order, product, productsQuery } from "../../schemas/lab10/shop.schema.js";
import { directories, lesson, scheduleQuery } from "../../schemas/lab10/schedule.schema.js";

const migration = new URL("../../../sql/lab10.sql", import.meta.url);
const byId = { schema: { params: idParams } };

export default async function routes(app) {
  const db = app.pg;
  const admin = [app.requireAdmin];
  let initialized;
  app.addHook("preHandler", async () => {
    initialized ??= (async () => {
      const { rows: [row] } = await db.query(
        "SELECT to_regclass('lab10.seed_versions') IS NOT NULL AS ready",
      );
      if (!row.ready) await db.query(await readFile(migration, "utf8"));
    })().catch(error => {
      initialized = undefined;
      throw error;
    });
    await initialized;
  });

  app.setErrorHandler((error, request, reply) => {
    if (error.validation) {
      return reply.code(400).send({ error: "Неверные параметры запроса. " + error.message });
    }
    if (error.statusCode >= 400 && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    if (error.code === "23503") {
      return reply.code(request.method === "DELETE" ? 409 : 400).send({
        error: request.method === "DELETE" ? "Эта запись используется в других данных." : "Связанная запись не найдена.",
      });
    }
    if (error.code === "23505") {
      return reply.code(409).send({ error: "Такая запись уже есть или это время занято." });
    }
    const message = ["42P01", "3F000", "42501"].includes(error.code)
      ? "Проверьте права PostgreSQL и выполните backend/sql/lab10.sql в базе приложения."
      : databaseErrorMessage(error);
    if (!message) throw error;
    request.log.error({ code: error.code }, "Lab10 PostgreSQL unavailable");
    return reply.code(503).send({ error: message });
  });

  app.get("/categories", async () => shop.getCategories(db));
  app.get("/products", { schema: { querystring: productsQuery } }, async request => {
    const { page, category, q } = request.query;
    return shop.getProducts(db, { page: Number(page), limit: 6, categoryId: category, search: q?.trim() });
  });
  app.post("/products/:id/buy", byId, async request => {
    return shop.buy(db, [{ id: request.params.id, quantity: 1 }], true);
  });

  app.get("/task1/product/:id", byId, async request => shop.getProduct(db, request.params.id));
  app.get("/task1/orders", async () => shop.getOrders(db));
  app.get("/task1/orders/:id", byId, async request => shop.getOrder(db, request.params.id));
  app.post("/task1/categories", { onRequest: admin, schema: { body: category } }, async (request, reply) =>
    reply.code(201).send(await shop.createCategory(db, request.body)));
  app.post("/task1/products", { onRequest: admin, schema: { body: product } }, async (request, reply) =>
    reply.code(201).send(await shop.createProduct(db, request.body)));
  app.post("/task1/orders", { schema: { body: order } }, async (request, reply) =>
    reply.code(201).send(await shop.buy(db, request.body.items)));

  app.get("/task2/schedule", { schema: { querystring: scheduleQuery } }, async request => {
    return schedule.listLessons(db, request.query);
  });
  registerEdits("schedule", "lessons", lesson);
  for (const [table, properties] of Object.entries(directories)) {
    const endpoint = "directories/" + table;
    app.get("/task2/" + endpoint, async () => schedule.listDirectory(db, table));
    registerEdits(endpoint, table, object(properties));
  }

  function registerEdits(endpoint, table, body) {
    const url = "/task2/" + endpoint;
    app.post(url, { onRequest: admin, schema: { body } }, async (request, reply) =>
      reply.code(201).send(await schedule.save(db, table, request.body)));
    app.put(url + "/:id", { onRequest: admin, schema: { params: idParams, body } }, async request =>
      schedule.save(db, table, request.body, request.params.id));
    app.delete(url + "/:id", { ...byId, onRequest: admin }, async request => schedule.remove(db, table, request.params.id));
  }
}
