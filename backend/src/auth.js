import { randomBytes } from "node:crypto";
import fastifyJwt from "@fastify/jwt";

export function registerAuth(app) {
  const secret = process.env.JWT_SECRET || randomBytes(32).toString("hex");
  app.register(fastifyJwt, { secret, sign: { expiresIn: "15m" }, verify: { algorithms: ["HS256"] } });
  app.decorate("authenticate", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });
  app.decorate("requireAdmin", async (request, reply) => {
    await app.authenticate(request, reply);
    if (reply.sent) return;
    if (request.user.role !== "admin") {
      return reply.code(403).send({ error: "Forbidden: admin only" });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      const { rowCount } = await app.pg.query(
        "SELECT 1 FROM lab11.users u JOIN lab11.roles r ON r.id = u.role_id WHERE u.id = $1 AND r.name = 'admin'",
        [request.user.id],
      );
      if (!rowCount) return reply.code(403).send({ error: "Forbidden: admin only" });
    }
  });
}
