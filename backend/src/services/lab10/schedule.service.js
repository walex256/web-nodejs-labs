import { directories, lesson, lessonFilters } from "../../schemas/lab10/schedule.schema.js";
import { clientError } from "./shop.service.js";

export async function listDirectory(db, table) {
  const { rows } = await db.query("SELECT * FROM lab10." + table + " ORDER BY id");
  return rows;
}

export async function listLessons(db, filters) {
  const values = [];
  const conditions = [];
  for (const [filter, column] of Object.entries(lessonFilters)) {
    if (!filters[filter]) continue;
    values.push(filters[filter]);
    conditions.push("l." + column + " = $" + values.length + "::bigint");
  }
  const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
  const { rows } = await db.query(
    "SELECT l.*, to_char(l.starts_at, 'HH24:MI') AS starts_at, " +
    "g.name AS group_name, r.name AS room_name, b.name AS building_name, " +
    "s.name AS subject_name, p.name AS teacher_name, lt.name AS type_name " +
    "FROM lab10.lessons l JOIN lab10.groups g ON g.id = l.group_id " +
    "JOIN lab10.rooms r ON r.id = l.room_id JOIN lab10.buildings b ON b.id = r.building_id " +
    "JOIN lab10.subjects s ON s.id = l.subject_id JOIN lab10.teachers t ON t.id = l.teacher_id " +
    "JOIN lab10.people p ON p.id = t.person_id JOIN lab10.lesson_types lt ON lt.id = l.type_id " +
    where + " ORDER BY l.week, l.day, l.starts_at, g.name, l.id",
    values,
  );
  return rows;
}

export async function save(db, table, fields, id) {
  // Таблица и столбцы берутся только из схем приложения.
  const columns = Object.keys(table === "lessons" ? lesson.properties : directories[table]);
  const values = columns.map(key => typeof fields[key] === "string" ? fields[key].trim() : fields[key]);
  const placeholders = columns.map((_, index) => "$" + (index + 1));
  const sql = id === undefined
    ? "INSERT INTO lab10." + table + " (" + columns.join(", ") + ") VALUES (" + placeholders.join(", ") + ") RETURNING *"
    : "UPDATE lab10." + table + " SET " + columns.map((column, i) => column + " = " + placeholders[i]).join(", ") +
      " WHERE id = $" + (values.length + 1) + "::bigint RETURNING *";
  const { rows: [row] } = await db.query(sql, id === undefined ? values : [...values, id]);
  if (!row) throw clientError(404, "Запись не найдена");
  return row;
}

export async function remove(db, table, id) {
  const { rows: [row] } = await db.query(
    "DELETE FROM lab10." + table + " WHERE id = $1::bigint RETURNING id", [id],
  );
  if (!row) throw clientError(404, "Запись не найдена");
  return row;
}
