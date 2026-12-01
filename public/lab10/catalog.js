import { act, api, categories, element, link, productCard } from "./ui.js";
import { addToCart, updateCartLink } from "./cart-storage.js";

const form = document.querySelector("#filters");
const status = document.querySelector("#status");
const list = document.querySelector("#products");
const pageLabel = document.querySelector("#page");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const shop = Boolean(document.querySelector("#cart-link"));
let page = 1;
let pages = 1;
let busy = false;

function render(product) {
  const card = productCard(product);
  const button = element("button", shop ? "Добавить в корзину" : "Купить");
  button.disabled = product.amount === 0;
  if (shop) {
    const details = element("p");
    details.append(link("product.html?id=" + product.id, "Карточка товара"));
    card.append(details);
    button.addEventListener("click", () => act(status, () => addToCart(product.id), [button]));
  } else {
    button.addEventListener("click", () => load(async () => {
      const { orderId } = await api("products/" + product.id + "/buy", "POST");
      return "Покупка оформлена. Номер заказа " + orderId + ".";
    }));
  }
  card.append(button);
  return card;
}

async function load(before) {
  if (busy) return;
  busy = true;
  const controls = [...form.querySelectorAll("button"), previous, next, ...list.querySelectorAll("button:not(:disabled)")];
  await act(status, async () => {
    const message = await before?.();
    const parameters = new URLSearchParams({ page });
    const { category, q } = form.elements;
    if (category.value) parameters.set("category", category.value);
    if (q.value.trim()) parameters.set("q", q.value.trim());
    const result = await api("products?" + parameters);
    pages = Math.max(1, Math.ceil(result.total / result.limit));
    list.replaceChildren(...(result.data.length ? result.data.map(render) : [element("p", "Товары не найдены.")]));
    pageLabel.textContent = "Страница " + page + " из " + pages + " · Найдено: " + result.total;
    return message;
  }, controls);
  previous.disabled = page <= 1;
  next.disabled = page >= pages;
  busy = false;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  page = 1;
  load();
});
document.querySelector("#show-all").addEventListener("click", () => {
  form.reset();
  page = 1;
  load();
});
previous.addEventListener("click", () => { page--; load(); });
next.addEventListener("click", () => { page++; load(); });
window.addEventListener("pageshow", updateCartLink);
updateCartLink();
load(async () => categories(form.elements.category, await api("categories"), "Все категории"));
