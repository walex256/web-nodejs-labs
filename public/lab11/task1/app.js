import { act } from "/lab9/ui.js";
import { api, clearSession, currentSession, saveSession } from "../session.js";

const register = document.querySelector("#register");
const login = document.querySelector("#login");
const passwordForm = document.querySelector("#change-password");
const logout = document.querySelector("#logout");
const status = document.querySelector("#status");

function renderSession() {
  const user = currentSession()?.user;
  document.querySelector("#session").textContent = user ?
    "Вы вошли как " + user.login + " · " + (user.role === "admin" ? "Администратор" : "Пользователь") :
    "Вы не вошли в систему.";
  document.querySelector("#guest").hidden = Boolean(user);
  logout.hidden = passwordForm.hidden = !user;
}

function submit(form, output, operation) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    act(output, () => operation(body), [form.querySelector("button")]);
  });
}

submit(register, status, async body => {
  await api("register", "POST", body);
  register.reset();
  login.elements.login.value = body.login;
  login.elements.password.focus();
  return "Аккаунт создан. Войдите с этим логином.";
});
submit(login, status, async body => {
  const session = await api("login", "POST", body);
  saveSession(session);
  login.reset();
  renderSession();
  return "Вход выполнен. Токен действует 15 минут.";
});
submit(passwordForm, document.querySelector("#password-status"), async body => {
  const result = await api("password", "PATCH", body);
  passwordForm.reset();
  return result.message;
});

logout.addEventListener("click", () => {
  clearSession();
  passwordForm.reset();
  document.querySelector("#password-status").textContent = "";
  renderSession();
  status.classList.remove("error");
  status.textContent = "Вы вышли из системы.";
});

for (const endpoint of ["profile", "admin"]) {
  const button = document.querySelector("#" + endpoint);
  button.addEventListener("click", () => act(status, async () => {
    const result = await api(endpoint);
    if (endpoint === "admin") return result.message;
    return "Профиль №" + result.id + " · " + result.login + " · " + result.role;
  }, [button]));
}

renderSession();
if (currentSession()) {
  api("profile").catch(error => {
    if (error.status === 401) { clearSession(); renderSession(); }
  });
}
