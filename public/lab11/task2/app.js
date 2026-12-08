import { act, element } from "/lab9/ui.js";
import { api, currentSession } from "../session.js";

const form = document.querySelector("#editor");
const status = document.querySelector("#status");
const card = document.querySelector("#card");
const list = document.querySelector("#users");
const generated = document.querySelector("#generated");
const password = document.querySelector("#generated-password");
let profile;
let admin = false;
let editing;

function dismissPassword() {
  generated.hidden = true;
  password.textContent = "";
}

function displayPassword(value) {
  password.textContent = value;
  generated.hidden = false;
  document.querySelector("#hide-password").focus();
}

function edit(user) {
  editing = user?.id;
  form.reset();
  document.querySelector("#editor-title").textContent = editing ? "Редактировать пользователя №" + editing : "Создать пользователя";
  document.querySelector("#password-field").hidden = Boolean(editing);
  if (user) {
    form.elements.login.value = user.login;
    form.elements.role.value = user.role;
    form.elements.login.focus();
  }
}

function button(label, fn) {
  const control = element("button", label);
  control.type = "button";
  control.addEventListener("click", () => act(status, fn, [control]));
  return control;
}

async function loadUsers() {
  const users = await api("users");
  list.replaceChildren(...users.map(user => {
    const row = element("li", "№" + user.id + " · " + user.login + " ");
    if (profile) row.append(button("Открыть", () => {
      dismissPassword();
      return showUser(user.id);
    }));
    return row;
  }));
  if (!users.length) list.append(element("li", "Пользователей пока нет."));
}

async function showUser(id) {
  const user = await api("users/" + id);
  card.replaceChildren(element("strong", user.login),
    element("p", "№" + user.id + " · " + (user.role === "admin" ? "Администратор" : "Пользователь")),
    element("p", "Создан " + new Date(user.created_at).toLocaleString("ru-RU")));
  if (!admin) return;
  card.append(button("Редактировать", () => { edit(user); }));
  card.append(button("Сгенерировать новый пароль", async () => {
    if (!confirm("Заменить текущий пароль этого пользователя?")) return;
    const data = await api("users/" + id + "/password", "POST");
    displayPassword(data.generatedPassword);
    return "Пароль заменён.";
  }));
  card.append(button("Удалить", async () => {
    if (!confirm("Удалить пользователя «" + user.login + "»?")) return;
    await api("users/" + id, "DELETE");
    if (editing === id) edit();
    card.textContent = "Выберите пользователя.";
    await loadUsers();
    return "Пользователь удалён.";
  }));
}

form.addEventListener("submit", event => {
  event.preventDefault();
  dismissPassword();
  const { login, role, password } = Object.fromEntries(new FormData(form));
  const id = editing;
  const fields = { login, role };
  if (!id && password) fields.password = password;
  act(status, async () => {
    const user = await api(id ? "users/" + id : "users", id ? "PATCH" : "POST", fields);
    edit();
    if (user.generatedPassword) displayPassword(user.generatedPassword);
    await loadUsers();
    await showUser(user.id);
    return id ? "Изменения сохранены." : "Пользователь создан.";
  }, [...form.querySelectorAll("button")]);
});

document.querySelector("#new-user").addEventListener("click", () => { dismissPassword(); edit(); });
document.querySelector("#hide-password").addEventListener("click", dismissPassword);
await act(status, async () => {
  if (currentSession()?.token) {
    try { profile = await api("profile"); }
    catch (error) { if (error.status !== 401) throw error; }
  }
  admin = profile?.role === "admin";
  document.querySelector("#access").textContent = profile ? "Вы вошли как " + profile.login : "Гостевой доступ";
  form.hidden = !admin;
  if (profile) card.textContent = "Выберите пользователя в списке.";
  await loadUsers();
});
