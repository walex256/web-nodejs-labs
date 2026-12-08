import { act, api, element } from "../ui.js";
import { showAdminAccess } from "/lab11/session.js";

const filterForm = document.querySelector("#filters");
const lessonForm = document.querySelector("#lesson-form");
const directoryForm = document.querySelector("#directory-form");
const directorySelect = document.querySelector("#directory");
const scheduleStatus = document.querySelector("#schedule-status");
const lessonStatus = document.querySelector("#lesson-status");
const directoryStatus = document.querySelector("#directory-status");
const days = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const name = ["name", "Название", "text", 100];
const definitions = {
  people: ["Физические лица", [["name", "ФИО", "text", 100]]],
  departments: ["Кафедры", [name]],
  positions: ["Должности", [name]],
  teachers: ["Преподаватели", [
    ["person_id", "Физическое лицо", "people"],
    ["department_id", "Кафедра", "departments"],
    ["position_id", "Должность", "positions"],
  ]],
  buildings: ["Корпуса", [name, ["address", "Адрес", "text", 255]]],
  rooms: ["Аудитории", [name, ["building_id", "Корпус", "buildings"]]],
  subjects: ["Дисциплины", [name]],
  groups: ["Группы", [name]],
  lesson_types: ["Типы занятий", [name]],
};
const week = ["week", "Неделя", "weeks"];
const day = ["day", "День", "days"];
const references = [
  ["group", "Группа", "groups"],
  ["room", "Аудитория", "rooms"],
  ["subject", "Дисциплина", "subjects"],
  ["teacher", "Преподаватель", "teachers"],
  ["type", "Тип занятия", "lesson_types"],
];
const filterFields = [week, ...references.slice(0, 1), day, ...references.slice(1)];
const lessonFields = [week, day, ["starts_at", "Время", "time"], ...references.map(([key, label, type]) => [key + "_id", label, type])];
const buttons = form => [...form.querySelectorAll("button")];
let data = {};
let editingLesson;
let editingDirectory;
let canEdit = false;

function find(type, id) {
  return data[type]?.find(item => item.id === Number(id));
}

function labelFor(type, record) {
  if (type === "teachers") {
    return [find("people", record.person_id), find("departments", record.department_id), find("positions", record.position_id)]
      .map(item => item?.name).filter(Boolean).join(" · ");
  }
  if (type === "rooms") return (find("buildings", record.building_id)?.name ?? "") + " · " + record.name;
  if (type === "buildings") return record.name + " · " + record.address;
  return record.name;
}

function field([name, label, type, max], value, optional) {
  const wrapper = element("label", label, "field");
  let input;
  if (type === "text" || type === "time") {
    input = document.createElement("input");
    input.type = type;
    if (type === "text") input.maxLength = max;
  } else {
    input = document.createElement("select");
    input.add(new Option(optional ? "Все" : "Выберите", ""));
    let options;
    if (type === "weeks") options = [[1, "Первая неделя"], [2, "Вторая неделя"]];
    else if (type === "days") options = days.map((name, i) => [i + 1, name]);
    else options = data[type].map(row => [row.id, labelFor(type, row)]);
    for (const [id, title] of options) input.add(new Option(title, id));
  }
  input.name = name;
  input.required = !optional;
  input.value = value ?? "";
  wrapper.append(input);
  return wrapper;
}

function fields(container, definitions, values = {}, optional = false) {
  document.querySelector(container).replaceChildren(
    ...definitions.map(definition => field(definition, values[definition[0]], optional)),
  );
}

function values(form) {
  return Object.fromEntries(new FormData(form));
}

function body(form, definitions) {
  const result = values(form);
  for (const [key, , type] of definitions) {
    if (type !== "text" && type !== "time") result[key] = Number(result[key]);
  }
  return result;
}

function showLessonForm(lesson) {
  editingLesson = lesson?.id;
  document.querySelector("#lesson-title").textContent = editingLesson ? "Редактировать занятие" : "Добавить занятие";
  document.querySelector("#cancel-lesson").hidden = !editingLesson;
  fields("#lesson-fields", lessonFields, lesson);
}

function showDirectoryForm(record) {
  editingDirectory = record?.id;
  document.querySelector("#directory-title").textContent = editingDirectory ? "Редактировать запись" : "Добавить запись";
  document.querySelector("#cancel-directory").hidden = !editingDirectory;
  fields("#directory-fields", definitions[directorySelect.value][1], record);
}

function action(label, handler) {
  const button = element("button", label);
  button.type = "button";
  button.addEventListener("click", handler);
  return button;
}

async function loadDirectories() {
  const entries = await Promise.all(Object.keys(definitions).map(async key =>
    [key, await api("task2/directories/" + key)]));
  data = Object.fromEntries(entries);
}

function directoryList() {
  const key = directorySelect.value;
  const list = document.querySelector("#directory-list");
  list.replaceChildren(...data[key].map(record => {
    const item = element("li", labelFor(key, record) + " ");
    const remove = action("Удалить", () => {
      if (!confirm("Удалить запись из справочника?")) return;
      act(directoryStatus, async () => {
        await api("task2/directories/" + key + "/" + record.id, "DELETE");
        await refreshDirectories();
        return "Запись удалена.";
      }, [remove, directorySelect]);
    });
    item.append(action("Редактировать", () => {
      showDirectoryForm(record);
      directoryStatus.textContent = "";
      directoryForm.querySelector("input, select")?.focus();
    }), remove);
    return item;
  }));
  if (!data[key].length) list.append(element("li", "Записей пока нет."));
  showDirectoryForm();
}

async function loadSchedule() {
  const query = new URLSearchParams(Object.entries(values(filterForm)).filter(([, value]) => value));
  const lessons = await api("task2/schedule?" + query);
  const table = document.querySelector("#lessons");
  table.replaceChildren(...lessons.map(lesson => {
    const row = document.createElement("tr");
    for (const value of [lesson.week, days[lesson.day - 1], lesson.starts_at, lesson.group_name,
      lesson.building_name + " · " + lesson.room_name, lesson.subject_name, lesson.teacher_name, lesson.type_name]) {
      row.insertCell().textContent = value;
    }
    const remove = action("Удалить", () => {
      if (!confirm("Удалить занятие?")) return;
      act(scheduleStatus, async () => {
        await api("task2/schedule/" + lesson.id, "DELETE");
        if (editingLesson === lesson.id) showLessonForm();
        await loadSchedule();
        return "Занятие удалено.";
      }, [remove, ...buttons(filterForm)]);
    });
    const actions = row.insertCell();
    if (!canEdit) return row;
    actions.append(action("Редактировать", () => {
      showLessonForm(lesson);
      lessonStatus.textContent = "";
      lessonForm.querySelector("input").focus();
    }), remove);
    return row;
  }));
  if (!lessons.length) {
    const cell = table.insertRow().insertCell();
    cell.colSpan = 9;
    cell.textContent = "Занятия не найдены.";
  }
}

async function refreshDirectories() {
  const filter = values(filterForm);
  const draft = values(lessonForm);
  await loadDirectories();
  directoryList();
  fields("#filter-fields", filterFields, filter, true);
  fields("#lesson-fields", lessonFields, draft);
  await loadSchedule();
}

filterForm.addEventListener("submit", event => {
  event.preventDefault();
  act(scheduleStatus, loadSchedule, buttons(filterForm));
});
document.querySelector("#show-all").addEventListener("click", () => {
  filterForm.reset();
  act(scheduleStatus, loadSchedule, buttons(filterForm));
});
lessonForm.addEventListener("submit", event => {
  event.preventDefault();
  const payload = body(lessonForm, lessonFields);
  const id = editingLesson;
  act(lessonStatus, async () => {
    await api("task2/schedule" + (id ? "/" + id : ""), id ? "PUT" : "POST", payload);
    showLessonForm();
    await loadSchedule();
    return "Занятие сохранено.";
  }, buttons(lessonForm));
});
directoryForm.addEventListener("submit", event => {
  event.preventDefault();
  const key = directorySelect.value;
  const payload = body(directoryForm, definitions[key][1]);
  const id = editingDirectory;
  act(directoryStatus, async () => {
    await api("task2/directories/" + key + (id ? "/" + id : ""), id ? "PUT" : "POST", payload);
    await refreshDirectories();
    return "Запись сохранена.";
  }, [...buttons(directoryForm), directorySelect]);
});
directorySelect.addEventListener("change", () => {
  directoryList();
  directoryStatus.textContent = "";
});
document.querySelector("#cancel-lesson").addEventListener("click", () => showLessonForm());
document.querySelector("#cancel-directory").addEventListener("click", () => showDirectoryForm());

for (const [key, [label]] of Object.entries(definitions)) directorySelect.add(new Option(label, key));
act(scheduleStatus, async () => {
  canEdit = await showAdminAccess(document.querySelector("#edit-access"));
  await loadDirectories();
  fields("#filter-fields", filterFields, {}, true);
  if (canEdit) {
    lessonForm.hidden = document.querySelector("#directory-section").hidden = false;
    showLessonForm();
    directoryList();
  }
  await loadSchedule();
}, [...buttons(filterForm), ...buttons(lessonForm), ...buttons(directoryForm), directorySelect]);
