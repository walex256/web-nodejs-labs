import { post } from "../api.js";

const cards = document.querySelectorAll(".panel:has(img)");
const collection = fetch("lab12.postman_collection.json")
  .then(response => response.json()).catch(() => null);

cards.forEach((card, index) => {
  const button = document.createElement("button");
  button.textContent = "Повторить запрос";
  const result = document.createElement("pre");
  result.setAttribute("role", "status");
  card.append(button, result);
  button.onclick = async () => {
    button.disabled = true;
    result.className = "";
    result.textContent = "Отправляем запрос…";
    try {
      const { request } = (await collection).item[index];
      const path = request.url.split("/api/lab12/")[1];
      const { http, data } = await post(path, JSON.parse(request.body.raw));
      result.className = http === 200 ? "success" : "error";
      result.textContent = "HTTP " + http + " · POST /api/lab12/" + path + "\n" +
        JSON.stringify(data, null, 2);
    } catch {
      result.className = "error";
      result.textContent = "Не удалось загрузить коллекцию или получить ответ сервера.";
    } finally {
      button.disabled = false;
    }
  };
});
