import bcrypt from "bcrypt";
import * as users from "../../services/lab11/user.service.js";
import { changePassword, credentials } from "../../schemas/lab11/index.js";

const invalidLogin = { error: "Неверный логин или пароль" };
export const loginTaken = { error: "Пользователь с таким логином уже существует" };
export const passwordTooLong = { error: "Пароль длиннее 72 байт" };
export const rounds = 10;
export const tooLong = password => Buffer.byteLength(password, "utf8") > 72;
const dummyHash = bcrypt.hash("lab11-timing-placeholder", rounds);

export default async function authRoutes(app) {
  const db = app.pg;
  app.post("/register", { schema: { body: credentials } }, async (request, reply) => {
    const { login, password } = request.body;
    if (tooLong(password)) return reply.code(400).send(passwordTooLong);
    const user = await users.createUser(db, { login, passwordHash: await bcrypt.hash(password, rounds) });
    return user ? reply.code(201).send(user) : reply.code(409).send(loginTaken);
  });

  app.post("/login", { schema: { body: credentials } }, async (request, reply) => {
    const { login, password } = request.body;
    if (tooLong(password)) return reply.code(400).send(passwordTooLong);
    const user = await users.findUserByLogin(db, login);
    const valid = await bcrypt.compare(password, user?.password_hash ?? await dummyHash);
    if (!user || !valid) return reply.code(401).send(invalidLogin);
    const profile = { id: user.id, login: user.login, role: user.role };
    reply.header("Cache-Control", "no-store");
    return { token: app.jwt.sign(profile), user: profile };
  });

  app.patch("/password", {
    onRequest: [app.authenticate],
    schema: { body: changePassword },
  }, async (request, reply) => {
    const { currentPassword, newPassword } = request.body;
    if ([currentPassword, newPassword].some(tooLong)) return reply.code(400).send(passwordTooLong);
    const hash = await users.findPassword(db, request.user.id);
    if (!hash) return reply.code(404).send({ error: "Пользователь не найден" });
    if (!(await bcrypt.compare(currentPassword, hash))) {
      return reply.code(401).send({ error: "Текущий пароль неверен" });
    }
    const updated = await users.setPassword(db, request.user.id, await bcrypt.hash(newPassword, rounds), hash);
    if (!updated) return reply.code(409).send({ error: "Пароль уже изменился. Повторите запрос." });
    return { message: "Пароль изменён" };
  });
}
