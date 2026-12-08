import { act, api, categories } from "../ui.js";
import { showAdminAccess } from "/lab11/session.js";

const categoryForm = document.querySelector("#category-form");
const productForm = document.querySelector("#product-form");

async function updateCategories() {
  categories(productForm.elements.category_id, await api("categories"), "Без категории");
}

categoryForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = categoryForm.elements.name.value;
  act(categoryForm.querySelector(".status"), async () => {
    const created = await api("task1/categories", "POST", { name });
    categoryForm.reset();
    await updateCategories();
    productForm.elements.category_id.value = created.id;
    return "Категория добавлена.";
  }, [...categoryForm.querySelectorAll("button")]);
});

productForm.addEventListener("submit", event => {
  event.preventDefault();
  const fields = productForm.elements;
  act(productForm.querySelector(".status"), async () => {
    const created = await api("task1/products", "POST", {
      title: fields.title.value,
      description: fields.description.value,
      price: Math.round(fields.price.valueAsNumber * 100),
      amount: fields.amount.valueAsNumber,
      category_id: fields.category_id.value ? Number(fields.category_id.value) : null,
    });
    productForm.reset();
    return "Товар №" + created.id + " добавлен.";
  }, [...productForm.querySelectorAll("button")]);
});

if (await showAdminAccess(document.querySelector("#access"))) {
  categoryForm.hidden = productForm.hidden = false;
  act(productForm.querySelector(".status"), updateCategories, [...productForm.querySelectorAll("button")]);
}
