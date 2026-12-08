const key = "lab11-session";

export function currentSession() {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  sessionStorage.setItem(key, JSON.stringify(session));
}

export function clearSession() {
  sessionStorage.removeItem(key);
}

export function sessionHeaders() {
  const token = currentSession()?.token;
  return token ? { Authorization: "Bearer " + token } : {};
}

export async function api(endpoint, method = "GET", body) {
  const headers = sessionHeaders();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch("/api/lab11/" + endpoint, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const messages = { Unauthorized: "Требуется вход.", "Forbidden: admin only": "Доступно только администратору." };
    const message = data?.message ?? data?.error;
    throw Object.assign(new Error("Ошибка " + response.status + ": " + (messages[message] ?? message ?? "Запрос не выполнен.")),
      { status: response.status });
  }
  return data;
}

export async function showAdminAccess(status) {
  try {
    if (currentSession()?.token) {
      await api("admin");
      status.textContent = "Режим администратора";
      return true;
    }
    status.textContent = "Для редактирования войдите как администратор.";
  } catch (error) {
    status.textContent = error.message;
  }
  const link = document.createElement("a");
  link.href = "/lab11/task1/";
  link.textContent = "Войти";
  status.append(" ", link);
  return false;
}
