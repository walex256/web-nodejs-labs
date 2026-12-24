import { post } from "../api.js";

const form = document.querySelector("form");
const submit = form.querySelector("button");
const clear = form.querySelector(".secondary");
const history = document.querySelector("#history");
const status = document.querySelector("[role=status]");
const key = "lab12.regex.history";
let entries = [];

function show({ time, source, pattern, matches, error, http }) {
  const card = document.createElement("article");
  card.className = "panel";
  function line(text, tag = "p") {
    const element = document.createElement(tag);
    element.textContent = text;
    card.append(element);
    return element;
  }
  const message = error || (matches.length ? "Соответствует" : "Не соответствует");
  const title = line(http ? "HTTP " + http + " · " + message : message, "h2");
  title.className = !error && matches.length ? "success" : "error";
  line(time, "small");
  line("Строка  " + source);
  line("Шаблон  " + pattern);
  if (matches?.length) {
    line("Совпадения (" + matches.length + ")  " +
      matches.map(value => JSON.stringify(value)).join(", "));
  }
  history.prepend(card);
}

try {
  const saved = JSON.parse(localStorage.getItem(key) || "[]");
  entries = saved.filter(item => item && typeof item.source === "string" &&
    typeof item.pattern === "string" && (item.error || Array.isArray(item.matches)));
  entries.slice().reverse().forEach(show);
} catch {
  status.textContent = "Не удалось загрузить историю. Проверьте доступ к хранилищу браузера.";
}

form.onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const { source, pattern } = Object.fromEntries(new FormData(form));
  submit.disabled = clear.disabled = true;
  status.textContent = "Поиск…";
  try {
    const { http, data } = await post("regex-check", { source, pattern });
    const entry = { time: new Date().toLocaleString("ru-RU"), source, pattern, http,
      matches: data.matches ?? [], error: data.error ?? data.message };
    status.textContent = "";
    show(entry);
    entries.unshift(entry);
    try {
      localStorage.setItem(key, JSON.stringify(entries));
    } catch {
      status.textContent = "История не сохранена. Проверьте доступ и свободное место в браузере.";
    }
  } catch {
    status.textContent = "Не удалось получить ответ сервера. Повторите проверку.";
  } finally {
    submit.disabled = clear.disabled = false;
  }
};

clear.onclick = () => {
  entries = [];
  history.replaceChildren();
  status.textContent = "История очищена.";
  try {
    localStorage.removeItem(key);
  } catch {
    status.textContent = "Не удалось удалить историю из хранилища браузера.";
  }
};
