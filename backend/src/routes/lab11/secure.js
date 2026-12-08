function profile({ id, login, role }) {
  return { id, login, role };
}

export default async function secureRoutes(app) {
  app.get("/profile", { onRequest: [app.authenticate] }, async request => profile(request.user));
  app.get("/admin", { onRequest: [app.requireAdmin] }, async request => ({
    message: "Добро пожаловать в админский раздел!",
    user: profile(request.user),
  }));
}
