import { rules, validate } from "../rules.mjs";

const form = document.querySelector("form");
const button = form.querySelector("button");
const status = document.querySelector("[role=status] p");
const details = document.querySelector("pre");
const names = Object.keys(rules);
let pending;

function showField(name, error) {
  const input = form.elements[name];
  input.setAttribute("aria-invalid", Boolean(error));
  input.nextElementSibling.textContent = error || rules[name].hint;
}

for (const name of names) {
  const input = form.elements[name];
  input.nextElementSibling.textContent = rules[name].hint;
  input.oninput = () => showField(name, form.elements.method.value === "no-check"
    ? validate(name, input.value) : "");
}

form.elements.method.onchange = () => names.forEach(name => showField(name, ""));

form.oninput = () => {
  pending?.abort();
  status.textContent = details.textContent = "";
};

form.onsubmit = async event => {
  event.preventDefault();
  const { method, ...student } = Object.fromEntries(new FormData(form));
  details.textContent = "";
  if (method === "no-check") {
    const invalid = names.filter(name => {
      const error = validate(name, student[name]);
      showField(name, error);
      return Boolean(error);
    });
    if (invalid.length) {
      status.className = "error";
      status.textContent = "Исправьте выделенные поля. Запрос не отправлен.";
      form.elements[invalid[0]].focus();
      return;
    }
  }

  const url = "/api/lab12/" + method;
  pending = new AbortController();
  const timer = setTimeout(() => pending.abort("timeout"), 10000);
  button.disabled = true;
  status.className = "";
  status.textContent = "Проверяем…";
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student),
      signal: pending.signal,
    });
    const data = await response.json().catch(() => null);
    if (pending.signal.aborted) return;
    for (const name of names) showField(name, data?.errors?.[name]);
    status.className = response.ok && data ? "success" : "error";
    status.textContent = "HTTP " + response.status + " · " +
      (data?.message ?? data?.error ?? "Сервер не вернул JSON. Проверьте адрес API.");
    details.textContent = "POST " + url;
    if (data?.student) details.textContent += "\n" + JSON.stringify(data.student, null, 2);
  } catch (error) {
    if (error.name !== "AbortError") {
      status.className = "error";
      status.textContent = "Сервер не ответил. Проверьте подключение и повторите попытку.";
    }
  } finally {
    clearTimeout(timer);
    button.disabled = false;
    pending = null;
  }
};
