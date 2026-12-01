const key = "lab10-cart";

export function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(saved)) return [];
    const unique = new Map();
    for (const item of saved) {
      if (Number.isInteger(item?.id) && item.id > 0 &&
          Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 5) {
        unique.set(item.id, { id: item.id, quantity: item.quantity });
      }
    }
    return [...unique.values()].slice(0, 100);
  } catch {
    return [];
  }
}

export function writeCart(items) {
  localStorage.setItem(key, JSON.stringify(items));
}

export function updateCartLink() {
  const link = document.querySelector("#cart-link");
  if (link) link.textContent = "Моя корзина (" + readCart().reduce((sum, item) => sum + item.quantity, 0) + ")";
}

export function addToCart(id) {
  const items = readCart();
  const item = items.find(item => item.id === id);
  if (item?.quantity === 5) return "В корзине уже 5 шт. этого товара.";
  if (item) item.quantity++;
  else if (items.length < 100) items.push({ id, quantity: 1 });
  else return "Корзина заполнена.";
  writeCart(items);
  updateCartLink();
  return "Товар добавлен в корзину.";
}
