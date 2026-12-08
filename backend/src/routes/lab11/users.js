import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import * as users from "../../services/lab11/user.service.js";
import { createUser, editUser, userId } from "../../schemas/lab11/index.js";
import { loginTaken, passwordTooLong, rounds, tooLong } from "./auth.js";

const missing = { error: "Пользователь не найден" };
const generatePassword = () => randomBytes(18).toString("base64url");

export default async function userRoutes(app) {
  const db = app.pg;
  const admin = [app.requireAdmin];
  app.get("/users", async () => users.listUsers(db));
  app.get("/users/:id", { onRequest: [app.authenticate], schema: { params: userId } }, async (request, reply) => {
    const user = await users.getUser(db, request.params.id);
    return user ?? reply.code(404).send(missing);
  });

  app.post("/users", { onRequest: admin, schema: { body: createUser } }, async (request, reply) => {
    const { login, role, password } = request.body;
    const generatedPassword = password === undefined ? generatePassword() : undefined;
    const supplied = password ?? generatedPassword;
    if (tooLong(supplied)) return reply.code(400).send(passwordTooLong);
    const user = await users.createUser(db, { login, role, passwordHash: await bcrypt.hash(supplied, rounds) });
    if (!user) return reply.code(409).send(loginTaken);
    return reply.header("Cache-Control", "no-store").code(201).send({ ...user, role, generatedPassword });
  });

  app.patch("/users/:id", { onRequest: admin, schema: { params: userId, body: editUser } }, async (request, reply) => {
    const user = await users.updateUser(db, request.params.id, request.body.login, request.body.role);
    return user ?? reply.code(404).send(missing);
  });

  app.delete("/users/:id", { onRequest: admin, schema: { params: userId } }, async (request, reply) => {
    if (!(await users.deleteUser(db, request.params.id))) return reply.code(404).send(missing);
    return reply.code(204).send();
  });

  app.post("/users/:id/password", { onRequest: admin, schema: { params: userId } }, async (request, reply) => {
    const generatedPassword = generatePassword();
    const updated = await users.setPassword(db, request.params.id, await bcrypt.hash(generatedPassword, rounds));
    if (!updated) return reply.code(404).send(missing);
    return reply.header("Cache-Control", "no-store").send({ generatedPassword });
  });
}
