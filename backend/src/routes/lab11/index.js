import authRoutes, { loginTaken } from "./auth.js";
import secureRoutes from "./secure.js";
import userRoutes from "./users.js";
import { prepareUsers } from "../../services/lab11/user.service.js";
import { databaseErrorMessage } from "../../services/lab9/init.service.js";

export default async function routes(app) {
  const ensureUsers = prepareUsers(app.pg);
  app.setErrorHandler((error, request, reply) => {
    if (error.code === "23505") return reply.code(409).send(loginTaken);
    const message = ["42P01", "3F000", "42501"].includes(error.code)
      ? "Проверьте права PostgreSQL и выполните backend/sql/lab11.sql в базе приложения."
      : databaseErrorMessage(error);
    if (!message) throw error;
    request.log.error({ code: error.code }, "Lab11 PostgreSQL unavailable");
    return reply.code(503).send({ error: message });
  });

  app.register(async dbRoutes => {
    dbRoutes.addHook("preHandler", ensureUsers);
    dbRoutes.register(authRoutes);
    dbRoutes.register(userRoutes);
  });
  app.register(secureRoutes);
}
