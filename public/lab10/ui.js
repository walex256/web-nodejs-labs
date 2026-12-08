import { act, element, money } from "/lab9/ui.js";
import { sessionHeaders } from "/lab11/session.js";

export { act, element, money };

export async function api(endpoint, method = "GET", body) {
  const options = { method, headers: method === "GET" ? {} : sessionHeaders() };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const response = await fetch("/api/lab10/" + endpoint, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error("Ошибка " + response.status + ": " + (data?.message ?? data?.error ?? "Запрос не выполнен."));
    error.status = response.status;
    throw error;
  }
  return data;
}

export function link(href, label) {
  const node = element("a", label);
  node.href = href;
  return node;
}

export function categories(select, values, empty) {
  const value = select.value;
  select.replaceChildren(new Option(empty, ""), ...values.map(item => new Option(item.name, item.id)));
  if ([...select.options].some(option => option.value === value)) select.value = value;
}

export function productCard(product) {
  const card = element("article", undefined, "panel");
  card.append(
    element("h2", product.title),
    element("p", (product.category_title ?? "Без категории") + " · " + money(product.price) + " · На складе: " + product.amount),
  );
  return card;
}

export const dateTime = value => value ? new Date(value).toLocaleString("ru-RU") : "Дата неизвестна";
