import { readFile } from "node:fs/promises";

const migration = new URL("../../../sql/lab11.sql", import.meta.url);

export function prepareUsers(db) {
  let pending;
  return async () => {
    pending ??= (async () => {
      const { rows: [row] } = await db.query(
        "SELECT to_regclass('lab11.users') IS NOT NULL AND to_regclass('lab11.roles') IS NOT NULL AS ready",
      );
      if (!row.ready) await db.query(await readFile(migration, "utf8"));
    })().catch(error => {
      pending = undefined;
      throw error;
    });
    await pending;
  };
}

export async function findUserByLogin(db, login) {
  const { rows } = await db.query(
    "SELECT u.id, u.login, u.password_hash, r.name AS role " +
    "FROM lab11.users u JOIN lab11.roles r ON r.id = u.role_id WHERE u.login = $1",
    [login],
  );
  return rows[0];
}

export async function findPassword(db, id) {
  const { rows } = await db.query("SELECT password_hash FROM lab11.users WHERE id = $1", [id]);
  return rows[0]?.password_hash;
}

export async function createUser(db, { login, passwordHash, role = "user" }) {
  const { rows } = await db.query(
    "INSERT INTO lab11.users (login, password_hash, role_id) " +
    "VALUES ($1, $2, (SELECT id FROM lab11.roles WHERE name = $3)) " +
    "ON CONFLICT (login) DO NOTHING RETURNING id, login, role_id, created_at",
    [login, passwordHash, role],
  );
  return rows[0];
}

export async function listUsers(db) {
  const { rows } = await db.query("SELECT id, login FROM lab11.users ORDER BY id");
  return rows;
}

export async function getUser(db, id) {
  const { rows } = await db.query(
    "SELECT u.id, u.login, r.name AS role, u.created_at " +
    "FROM lab11.users u JOIN lab11.roles r ON r.id = u.role_id WHERE u.id = $1::bigint",
    [id],
  );
  return rows[0];
}

export async function updateUser(db, id, login, role) {
  const { rows } = await db.query(
    "UPDATE lab11.users SET login = $2, role_id = (SELECT id FROM lab11.roles WHERE name = $3) " +
    "WHERE id = $1::bigint RETURNING id, login, created_at",
    [id, login, role],
  );
  return rows[0] && { ...rows[0], role };
}

export async function deleteUser(db, id) {
  const { rowCount } = await db.query("DELETE FROM lab11.users WHERE id = $1::bigint", [id]);
  return rowCount > 0;
}

export async function setPassword(db, id, hash, previousHash = null) {
  const { rowCount } = await db.query(
    "UPDATE lab11.users SET password_hash = $2 WHERE id = $1::bigint AND ($3::text IS NULL OR password_hash = $3)",
    [id, hash, previousHash],
  );
  return rowCount > 0;
}
