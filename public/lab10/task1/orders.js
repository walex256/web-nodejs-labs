import { act, api, dateTime, element, link, money } from "../ui.js";

const lookup = document.querySelector("#lookup");
const status = document.querySelector("#status");
const list = document.querySelector("#orders");
const submit = lookup.querySelector("button");

async function listOrders() {
  const orders = await api("task1/orders");
  list.replaceChildren(...orders.map(order => {
    const card = element("article", undefined, "panel");
    card.append(link("orders.html?id=" + order.id, "Заказ №" + order.id));
    card.append(element("p", dateTime(order.created_at) + " · " + money(order.total)));
    return card;
  }));
  if (!orders.length) list.append(element("p", "Заказов пока нет."));
}

function showOrder(id) {
  return act(status, async () => {
    list.replaceChildren();
    const order = await api("task1/orders/" + encodeURIComponent(id));
    const card = element("article", undefined, "panel");
    card.append(element("h2", "Заказ №" + order.id), element("p", dateTime(order.created_at)));
    const entries = element("ul");
    for (const item of order.items) {
      const entry = element("li");
      entry.append(
        link("product.html?id=" + item.product_id, item.title),
        " · " + item.quantity + " × " + money(item.price) + " = " + money(item.subtotal),
      );
      entries.append(entry);
    }
    card.append(entries, element("p", "Итого: " + money(order.total)));
    list.append(card);
  }, [submit]);
}

lookup.addEventListener("submit", event => {
  event.preventDefault();
  const id = lookup.elements.id.value;
  history.replaceState(null, "", "?id=" + encodeURIComponent(id));
  showOrder(id);
});

const id = new URLSearchParams(location.search).get("id");
if (id) {
  lookup.elements.id.value = id;
  showOrder(id);
} else {
  act(status, listOrders, [submit]);
}
