import { post } from "../api.js";

const input = document.querySelector("input");
const result = document.querySelector("[role=status]");
const button = document.querySelector("button");
input.oninput = () => { result.textContent = ""; };
document.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  const recordBookNumber = input.value;
  button.disabled = true;
  result.className = "";
  result.textContent = "Проверяем…";
  try {
    const { http, data } = await post("manual-check", { recordBookNumber });
    if (input.value !== recordBookNumber) return;
    result.className = http === 200 ? "success" : "error";
    result.textContent = "HTTP " + http + " · " + (data.error ?? data.message);
  } catch {
    result.className = "error";
    result.textContent = "Не удалось получить ответ сервера.";
  } finally {
    button.disabled = false;
  }
};
