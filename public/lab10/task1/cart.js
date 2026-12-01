import { act, api, element, money, productCard } from "../ui.js";
import { readCart, writeCart } from "../cart-storage.js";

const items = document.querySelector("#items");
const status = document.querySelector("#status");
const total = document.querySelector("#total");
const checkout = document.querySelector("#checkout");
const order = document.querySelector("#order-link");
let cart = readCart();
let products = new Map();

function updateTotal() {
  const sum = cart.reduce((sum, item) => sum + (products.get(item.id)?.price ?? 0) * item.quantity, 0);
  total.textContent = "Итого: " + money(sum);
  if (cart.some(item => !products.has(item.id))) total.textContent += " · Недоступные товары не включены.";
  checkout.disabled = !cart.length;
}

function render() {
  items.replaceChildren(...cart.map(item => {
    const product = products.get(item.id);
    const card = product ? productCard(product) : element("article", "Товар №" + item.id + " не найден.", "panel");
    const label = element("label", "Количество", "field");
    const quantity = document.createElement("select");
    for (let value = 1; value <= 5; value++) quantity.add(new Option(value, value));
    quantity.value = item.quantity;
    quantity.addEventListener("change", () => {
      item.quantity = Number(quantity.value);
      writeCart(cart);
      updateTotal();
      status.textContent = "";
    });
    label.append(quantity);
    const remove = element("button", "Удалить из корзины");
    remove.addEventListener("click", () => {
      cart = cart.filter(entry => entry.id !== item.id);
      writeCart(cart);
      status.textContent = "";
      render();
    });
    card.append(label, remove);
    return card;
  }));
  if (!cart.length) items.append(element("p", "Корзина пуста."));
  updateTotal();
}

checkout.addEventListener("click", async () => {
  await act(status, async () => {
    const { orderId } = await api("task1/orders", "POST", { items: cart });
    cart = [];
    writeCart(cart);
    render();
    order.href = "orders.html?id=" + orderId;
    order.hidden = false;
    return "Заказ №" + orderId + " оформлен.";
  }, [checkout, ...items.querySelectorAll("button, select")]);
  updateTotal();
});

act(status, async () => {
  const entries = await Promise.all(cart.map(async item => {
    try {
      return await api("task1/product/" + item.id);
    } catch (error) {
      if (error.status !== 404) throw error;
      return null;
    }
  }));
  products = new Map(entries.filter(Boolean).map(product => [product.id, product]));
  render();
});
