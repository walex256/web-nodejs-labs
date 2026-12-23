import { RECORD_BOOK_RE } from "../rules.mjs";

const input = document.querySelector("input");
const result = document.querySelector("[role=status]");
input.oninput = () => { result.textContent = ""; };
document.querySelector("form").onsubmit = event => {
  event.preventDefault();
  const ok = RECORD_BOOK_RE.test(input.value);
  result.className = ok ? "success" : "error";
  result.textContent = ok ? "Номер зачётной книжки корректен" : "Ошибка формата номера";
};
