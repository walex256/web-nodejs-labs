import { act, api, element, productCard } from "../ui.js";
import { addToCart, updateCartLink } from "../cart-storage.js";

const status = document.querySelector("#status");
const id = new URLSearchParams(location.search).get("id");
updateCartLink();
act(status, async () => {
  if (!id) throw new Error("Укажите ID товара.");
  const product = await api("task1/product/" + encodeURIComponent(id));
  const card = productCard(product);
  card.append(element("p", product.description || "Описание отсутствует."));
  const add = element("button", "Добавить в корзину");
  add.disabled = product.amount === 0;
  add.addEventListener("click", () => act(status, () => addToCart(product.id), [add]));
  card.append(add);
  document.querySelector("#product").replaceChildren(card);
});
