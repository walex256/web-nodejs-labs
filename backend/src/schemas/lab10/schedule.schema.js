import { id, integer, object, text, urlId } from "./shop.schema.js";

const named = { name: text(100) };
export const directories = {
  people: named,
  departments: named,
  positions: named,
  teachers: { person_id: id, department_id: id, position_id: id },
  buildings: { ...named, address: text(255) },
  rooms: { ...named, building_id: id },
  subjects: named,
  groups: named,
  lesson_types: named,
};

const lessonReferences = {
  group_id: id, room_id: id, subject_id: id, teacher_id: id, type_id: id,
};
export const lesson = object({
  week: integer(1, 53),
  day: integer(1, 7),
  starts_at: { type: "string", pattern: "^(?:[01][0-9]|2[0-3]):[0-5][0-9]$" },
  ...lessonReferences,
});

export const lessonFilters = {
  week: "week", group: "group_id", day: "day", room: "room_id",
  subject: "subject_id", teacher: "teacher_id", type: "type_id",
};

export const scheduleQuery = object({
  ...Object.fromEntries(Object.keys(lessonFilters).map(key => [key, urlId])),
  week: { type: "string", pattern: "^(?:[1-9]|[1-4][0-9]|5[0-3])$" },
  day: { type: "string", pattern: "^[1-7]$" },
}, []);
